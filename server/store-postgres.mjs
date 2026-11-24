// Postgres store for production (Supabase). Tables live in their own `binatna` schema, which
// Supabase's public REST API does not expose, and row level security is on with no policies, so
// only this server (connecting with the database password) can read or write them.
import postgres from "postgres";

export const SCHEMA_SQL = `
CREATE SCHEMA IF NOT EXISTS binatna;
CREATE TABLE IF NOT EXISTS binatna.requests (
  id text PRIMARY KEY, trip_id text NOT NULL, places integer NOT NULL, name text NOT NULL,
  email text NOT NULL, phone text NOT NULL, amount_cents integer NOT NULL,
  status text NOT NULL DEFAULT 'awaiting_payment', paid_cents integer, stripe_session_id text UNIQUE,
  stripe_email text, created_at text NOT NULL, updated_at text NOT NULL, paid_at text
);
CREATE TABLE IF NOT EXISTS binatna.passes (
  code text PRIMARY KEY, request_id text NOT NULL REFERENCES binatna.requests(id), seat integer NOT NULL,
  passenger text NOT NULL, issued_at text NOT NULL, boarded_at text, UNIQUE (request_id, seat)
);
CREATE TABLE IF NOT EXISTS binatna.stripe_events (id text PRIMARY KEY, received_at text NOT NULL);
CREATE TABLE IF NOT EXISTS binatna.staff_sessions (token_hash text PRIMARY KEY, expires_at bigint NOT NULL);
CREATE TABLE IF NOT EXISTS binatna.login_failures (ip text NOT NULL, at bigint NOT NULL);
CREATE INDEX IF NOT EXISTS login_failures_ip ON binatna.login_failures (ip, at);
CREATE TABLE IF NOT EXISTS binatna.stripe_payments (
  session_id text PRIMARY KEY, amount_cents integer NOT NULL, email text, created_at text NOT NULL, request_id text
);
CREATE TABLE IF NOT EXISTS binatna.settings (name text PRIMARY KEY, value text NOT NULL, updated_at text NOT NULL);
ALTER TABLE binatna.settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE binatna.stripe_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE binatna.requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE binatna.passes ENABLE ROW LEVEL SECURITY;
ALTER TABLE binatna.stripe_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE binatna.staff_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE binatna.login_failures ENABLE ROW LEVEL SECURITY;
`;

export function postgresStore(url = process.env.DATABASE_URL) {
  // prepare:false keeps it compatible with Supabase's transaction pooler (port 6543).
  const open = (u) => postgres(u, { prepare: false, max: 1, idle_timeout: 20, connect_timeout: 10, onnotice: () => {} });
  // Supabase's shared pooler lives at aws-0-<region> or aws-1-<region> depending on the project.
  // Try the configured host first, then the other one, and keep whichever answers.
  const candidates = [url];
  const m = /@aws-([01])-/.exec(url);
  if (m) candidates.push(url.replace(`@aws-${m[1]}-`, `@aws-${m[1] === "0" ? "1" : "0"}-`));
  let sql = open(url);
  let ready = null;
  async function connect() {
    let lastError;
    for (const [i, u] of candidates.entries()) {
      const s = i === 0 ? sql : open(u);
      try {
        await s.unsafe(SCHEMA_SQL);
        sql = s;
        return;
      } catch (e) {
        lastError = e;
        if (i > 0) s.end({ timeout: 1 }).catch(() => {});
      }
    }
    throw lastError;
  }
  const init = () => (ready ??= connect().catch((e) => { ready = null; throw e; }));
  const one = async (q) => { await init(); const rows = await q(); return rows[0] ? { ...rows[0] } : null; };
  const many = async (q) => { await init(); return (await q()).map((r) => ({ ...r })); };

  return {
    init,
    getRequest: (id) => one(() => sql`SELECT * FROM binatna.requests WHERE id = ${id}`),
    getRequestBySession: (sid) => one(() => sql`SELECT * FROM binatna.requests WHERE stripe_session_id = ${sid}`),
    async insertRequest(r) {
      await init();
      const rows = await sql`INSERT INTO binatna.requests
        (id, trip_id, places, name, email, phone, amount_cents, status, created_at, updated_at)
        VALUES (${r.id}, ${r.trip_id}, ${r.places}, ${r.name}, ${r.email}, ${r.phone}, ${r.amount_cents}, 'awaiting_payment', ${r.created_at}, ${r.created_at})
        ON CONFLICT (id) DO NOTHING RETURNING id`;
      return rows.length > 0;
    },
    async refreshRequest(id, r) {
      await init();
      const res = await sql`UPDATE binatna.requests SET trip_id = ${r.trip_id}, places = ${r.places}, name = ${r.name},
        email = ${r.email}, phone = ${r.phone}, amount_cents = ${r.amount_cents}, updated_at = ${r.updated_at}
        WHERE id = ${id} AND status = 'awaiting_payment'`;
      return res.count > 0;
    },
    async settle(id, { status, paidCents, sessionId, email, places, at }, passes) {
      await init();
      return sql.begin(async (tx) => {
        const res = await tx`UPDATE binatna.requests SET status = ${status}, paid_cents = ${paidCents},
          stripe_session_id = ${sessionId}, stripe_email = ${email}, places = ${places}, paid_at = ${at}, updated_at = ${at}
          WHERE id = ${id} AND status <> 'paid'`;
        if (res.count === 0) return false;
        for (const p of passes) {
          await tx`INSERT INTO binatna.passes (code, request_id, seat, passenger, issued_at)
            VALUES (${p.code}, ${id}, ${p.seat}, ${p.passenger}, ${at}) ON CONFLICT DO NOTHING`;
        }
        return true;
      });
    },
    passesFor: (id) => many(() => sql`SELECT * FROM binatna.passes WHERE request_id = ${id} ORDER BY seat`),
    getPass: (code) => one(() => sql`SELECT * FROM binatna.passes WHERE code = ${code}`),
    async board(code, at) {
      await init();
      return (await sql`UPDATE binatna.passes SET boarded_at = ${at} WHERE code = ${code} AND boarded_at IS NULL`).count > 0;
    },
    async claimEvent(id, at) {
      await init();
      return (await sql`INSERT INTO binatna.stripe_events (id, received_at) VALUES (${id}, ${at}) ON CONFLICT DO NOTHING`).count > 0;
    },
    allRequests: () => many(() => sql`SELECT * FROM binatna.requests ORDER BY trip_id, created_at DESC`),
    allPasses: () => many(() => sql`SELECT * FROM binatna.passes ORDER BY request_id, seat`),
    // Owner-set keys from /dashboard/integrations, stored as given and never returned to the browser.
    getSetting: (name) => one(() => sql`SELECT name, value, updated_at FROM binatna.settings WHERE name = ${name}`),
    allSettings: () => many(() => sql`SELECT name, value, updated_at FROM binatna.settings ORDER BY name`),
    async setSetting(name, value, at) {
      await init();
      await sql`INSERT INTO binatna.settings (name, value, updated_at) VALUES (${name}, ${value}, ${at})
        ON CONFLICT (name) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`;
    },
    async deleteSetting(name) { await init(); await sql`DELETE FROM binatna.settings WHERE name = ${name}`; },
    async addSession(hash, exp) {
      await init();
      await sql`DELETE FROM binatna.staff_sessions WHERE expires_at < ${Date.now()}`;
      await sql`INSERT INTO binatna.staff_sessions (token_hash, expires_at) VALUES (${hash}, ${exp})`;
    },
    async getSessionExpiry(hash) {
      const row = await one(() => sql`SELECT expires_at FROM binatna.staff_sessions WHERE token_hash = ${hash}`);
      return row ? Number(row.expires_at) : null;
    },
    async deleteSession(hash) { await init(); await sql`DELETE FROM binatna.staff_sessions WHERE token_hash = ${hash}`; },
    async countFailures(ip, since) {
      const row = await one(() => sql`SELECT COUNT(*)::int AS n FROM binatna.login_failures WHERE ip = ${ip} AND at > ${since}`);
      return row.n;
    },
    async addFailure(ip, at) { await init(); await sql`INSERT INTO binatna.login_failures (ip, at) VALUES (${ip}, ${at})`; },
    async clearFailures(ip, olderThan) { await init(); await sql`DELETE FROM binatna.login_failures WHERE ip = ${ip} OR at < ${olderThan}`; },
    async recordPayment({ sessionId, amountCents, email, at }) {
      await init();
      return (await sql`INSERT INTO binatna.stripe_payments (session_id, amount_cents, email, created_at)
        VALUES (${sessionId}, ${amountCents}, ${email}, ${at}) ON CONFLICT DO NOTHING`).count > 0;
    },
    getPayment: (sid) => one(() => sql`SELECT * FROM binatna.stripe_payments WHERE session_id = ${sid}`),
    openPaymentByEmail: (email) => one(() => sql`SELECT * FROM binatna.stripe_payments
      WHERE email = ${email} AND request_id IS NULL ORDER BY created_at DESC LIMIT 1`),
    async claimPayment(sessionId, r, passes) {
      await init();
      return sql.begin(async (tx) => {
        const res = await tx`UPDATE binatna.stripe_payments SET request_id = ${r.id} WHERE session_id = ${sessionId} AND request_id IS NULL`;
        if (res.count === 0) return false;
        await tx`INSERT INTO binatna.requests (id, trip_id, places, name, email, phone, amount_cents, status, paid_cents,
          stripe_session_id, stripe_email, created_at, updated_at, paid_at)
          VALUES (${r.id}, ${r.trip_id}, ${r.places}, ${r.name}, ${r.email}, ${r.phone}, ${r.amount_cents}, 'paid', ${r.paid_cents},
          ${sessionId}, ${r.stripe_email}, ${r.at}, ${r.at}, ${r.at})`;
        for (const p of passes) {
          await tx`INSERT INTO binatna.passes (code, request_id, seat, passenger, issued_at) VALUES (${p.code}, ${r.id}, ${p.seat}, ${p.passenger}, ${r.at})`;
        }
        return true;
      });
    },
    async insertPaidRequest(r, passes) {
      await init();
      await sql.begin(async (tx) => {
        await tx`INSERT INTO binatna.requests (id, trip_id, places, name, email, phone, amount_cents, status, paid_cents,
          stripe_session_id, stripe_email, created_at, updated_at, paid_at)
          VALUES (${r.id}, ${r.trip_id}, ${r.places}, ${r.name}, ${r.email}, ${r.phone}, ${r.amount_cents}, 'paid', ${r.paid_cents},
          ${r.session_id}, ${r.stripe_email}, ${r.at}, ${r.at}, ${r.at})`;
        for (const p of passes) {
          await tx`INSERT INTO binatna.passes (code, request_id, seat, passenger, issued_at) VALUES (${p.code}, ${r.id}, ${p.seat}, ${p.passenger}, ${r.at})`;
        }
      });
    },
    close: () => sql.end({ timeout: 2 }),
  };
}

export function storeFromEnv(env = process.env) {
  return env.DATABASE_URL ? postgresStore(env.DATABASE_URL) : null;
}
