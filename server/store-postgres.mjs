// Postgres store for production (Supabase). Tables live in their own `tripcelona` schema, which
// Supabase's public REST API does not expose, and row level security is on with no policies, so
// only this server (connecting with the database password) can read or write them.
import postgres from "postgres";

export const SCHEMA_SQL = `
CREATE SCHEMA IF NOT EXISTS tripcelona;
CREATE TABLE IF NOT EXISTS tripcelona.requests (
  id text PRIMARY KEY, trip_id text NOT NULL, places integer NOT NULL, name text NOT NULL,
  email text NOT NULL, phone text NOT NULL, amount_cents integer NOT NULL,
  status text NOT NULL DEFAULT 'awaiting_payment', paid_cents integer, stripe_session_id text UNIQUE,
  stripe_email text, created_at text NOT NULL, updated_at text NOT NULL, paid_at text
);
CREATE TABLE IF NOT EXISTS tripcelona.passes (
  code text PRIMARY KEY, request_id text NOT NULL REFERENCES tripcelona.requests(id), seat integer NOT NULL,
  passenger text NOT NULL, issued_at text NOT NULL, boarded_at text, UNIQUE (request_id, seat)
);
CREATE TABLE IF NOT EXISTS tripcelona.stripe_events (id text PRIMARY KEY, received_at text NOT NULL);
CREATE TABLE IF NOT EXISTS tripcelona.staff_sessions (token_hash text PRIMARY KEY, expires_at bigint NOT NULL);
CREATE TABLE IF NOT EXISTS tripcelona.login_failures (ip text NOT NULL, at bigint NOT NULL);
CREATE INDEX IF NOT EXISTS login_failures_ip ON tripcelona.login_failures (ip, at);
ALTER TABLE tripcelona.requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE tripcelona.passes ENABLE ROW LEVEL SECURITY;
ALTER TABLE tripcelona.stripe_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE tripcelona.staff_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE tripcelona.login_failures ENABLE ROW LEVEL SECURITY;
`;

export function postgresStore(url = process.env.DATABASE_URL) {
  // prepare:false keeps it compatible with Supabase's transaction pooler (port 6543).
  const sql = postgres(url, { prepare: false, max: 1, idle_timeout: 20, connect_timeout: 10, onnotice: () => {} });
  let ready = null;
  const init = () => (ready ??= sql.unsafe(SCHEMA_SQL).catch((e) => { ready = null; throw e; }));
  const one = async (q) => { await init(); const rows = await q(); return rows[0] ? { ...rows[0] } : null; };
  const many = async (q) => { await init(); return (await q()).map((r) => ({ ...r })); };

  return {
    init,
    getRequest: (id) => one(() => sql`SELECT * FROM tripcelona.requests WHERE id = ${id}`),
    getRequestBySession: (sid) => one(() => sql`SELECT * FROM tripcelona.requests WHERE stripe_session_id = ${sid}`),
    async insertRequest(r) {
      await init();
      const rows = await sql`INSERT INTO tripcelona.requests
        (id, trip_id, places, name, email, phone, amount_cents, status, created_at, updated_at)
        VALUES (${r.id}, ${r.trip_id}, ${r.places}, ${r.name}, ${r.email}, ${r.phone}, ${r.amount_cents}, 'awaiting_payment', ${r.created_at}, ${r.created_at})
        ON CONFLICT (id) DO NOTHING RETURNING id`;
      return rows.length > 0;
    },
    async refreshRequest(id, r) {
      await init();
      const res = await sql`UPDATE tripcelona.requests SET trip_id = ${r.trip_id}, places = ${r.places}, name = ${r.name},
        email = ${r.email}, phone = ${r.phone}, amount_cents = ${r.amount_cents}, updated_at = ${r.updated_at}
        WHERE id = ${id} AND status = 'awaiting_payment'`;
      return res.count > 0;
    },
    async settle(id, { status, paidCents, sessionId, email, places, at }, passes) {
      await init();
      return sql.begin(async (tx) => {
        const res = await tx`UPDATE tripcelona.requests SET status = ${status}, paid_cents = ${paidCents},
          stripe_session_id = ${sessionId}, stripe_email = ${email}, places = ${places}, paid_at = ${at}, updated_at = ${at}
          WHERE id = ${id} AND status <> 'paid'`;
        if (res.count === 0) return false;
        for (const p of passes) {
          await tx`INSERT INTO tripcelona.passes (code, request_id, seat, passenger, issued_at)
            VALUES (${p.code}, ${id}, ${p.seat}, ${p.passenger}, ${at}) ON CONFLICT DO NOTHING`;
        }
        return true;
      });
    },
    passesFor: (id) => many(() => sql`SELECT * FROM tripcelona.passes WHERE request_id = ${id} ORDER BY seat`),
    getPass: (code) => one(() => sql`SELECT * FROM tripcelona.passes WHERE code = ${code}`),
    async board(code, at) {
      await init();
      return (await sql`UPDATE tripcelona.passes SET boarded_at = ${at} WHERE code = ${code} AND boarded_at IS NULL`).count > 0;
    },
    async claimEvent(id, at) {
      await init();
      return (await sql`INSERT INTO tripcelona.stripe_events (id, received_at) VALUES (${id}, ${at}) ON CONFLICT DO NOTHING`).count > 0;
    },
    allRequests: () => many(() => sql`SELECT * FROM tripcelona.requests ORDER BY trip_id, created_at DESC`),
    allPasses: () => many(() => sql`SELECT * FROM tripcelona.passes ORDER BY request_id, seat`),
    async addSession(hash, exp) {
      await init();
      await sql`DELETE FROM tripcelona.staff_sessions WHERE expires_at < ${Date.now()}`;
      await sql`INSERT INTO tripcelona.staff_sessions (token_hash, expires_at) VALUES (${hash}, ${exp})`;
    },
    async getSessionExpiry(hash) {
      const row = await one(() => sql`SELECT expires_at FROM tripcelona.staff_sessions WHERE token_hash = ${hash}`);
      return row ? Number(row.expires_at) : null;
    },
    async deleteSession(hash) { await init(); await sql`DELETE FROM tripcelona.staff_sessions WHERE token_hash = ${hash}`; },
    async countFailures(ip, since) {
      const row = await one(() => sql`SELECT COUNT(*)::int AS n FROM tripcelona.login_failures WHERE ip = ${ip} AND at > ${since}`);
      return row.n;
    },
    async addFailure(ip, at) { await init(); await sql`INSERT INTO tripcelona.login_failures (ip, at) VALUES (${ip}, ${at})`; },
    async clearFailures(ip, olderThan) { await init(); await sql`DELETE FROM tripcelona.login_failures WHERE ip = ${ip} OR at < ${olderThan}`; },
    close: () => sql.end({ timeout: 2 }),
  };
}

export function storeFromEnv(env = process.env) {
  return env.DATABASE_URL ? postgresStore(env.DATABASE_URL) : null;
}
