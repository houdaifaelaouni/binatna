// SQLite store for local development and tests (node:sqlite, Node 22.5+).
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";

export function sqliteStore(path = process.env.DB_PATH || ".data/tripcelona.db") {
  if (path !== ":memory:") mkdirSync(dirname(resolve(path)), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS requests (
      id TEXT PRIMARY KEY, trip_id TEXT NOT NULL, places INTEGER NOT NULL, name TEXT NOT NULL,
      email TEXT NOT NULL, phone TEXT NOT NULL, amount_cents INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'awaiting_payment', paid_cents INTEGER, stripe_session_id TEXT UNIQUE,
      stripe_email TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL, paid_at TEXT
    );
    CREATE TABLE IF NOT EXISTS passes (
      code TEXT PRIMARY KEY, request_id TEXT NOT NULL REFERENCES requests(id), seat INTEGER NOT NULL,
      passenger TEXT NOT NULL, issued_at TEXT NOT NULL, boarded_at TEXT, UNIQUE (request_id, seat)
    );
    CREATE TABLE IF NOT EXISTS stripe_events (id TEXT PRIMARY KEY, received_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS staff_sessions (token_hash TEXT PRIMARY KEY, expires_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS login_failures (ip TEXT NOT NULL, at INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS login_failures_ip ON login_failures (ip, at);
  `);
  const p = (sql) => db.prepare(sql);
  const s = {
    getRequest: p("SELECT * FROM requests WHERE id = ?"),
    getRequestBySession: p("SELECT * FROM requests WHERE stripe_session_id = ?"),
    insertRequest: p(`INSERT INTO requests (id, trip_id, places, name, email, phone, amount_cents, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'awaiting_payment', ?, ?)`),
    refreshRequest: p(`UPDATE requests SET trip_id = ?, places = ?, name = ?, email = ?, phone = ?, amount_cents = ?, updated_at = ?
      WHERE id = ? AND status = 'awaiting_payment'`),
    markPaid: p(`UPDATE requests SET status = ?, paid_cents = ?, stripe_session_id = ?, stripe_email = ?, places = ?, paid_at = ?, updated_at = ?
      WHERE id = ? AND status <> 'paid'`),
    passesFor: p("SELECT * FROM passes WHERE request_id = ? ORDER BY seat"),
    insertPass: p("INSERT OR IGNORE INTO passes (code, request_id, seat, passenger, issued_at) VALUES (?, ?, ?, ?, ?)"),
    getPass: p("SELECT * FROM passes WHERE code = ?"),
    board: p("UPDATE passes SET boarded_at = ? WHERE code = ? AND boarded_at IS NULL"),
    claimEvent: p("INSERT OR IGNORE INTO stripe_events (id, received_at) VALUES (?, ?)"),
    allRequests: p("SELECT * FROM requests ORDER BY trip_id, created_at DESC"),
    allPasses: p("SELECT * FROM passes ORDER BY request_id, seat"),
    addSession: p("INSERT INTO staff_sessions (token_hash, expires_at) VALUES (?, ?)"),
    getSession: p("SELECT expires_at FROM staff_sessions WHERE token_hash = ?"),
    delSession: p("DELETE FROM staff_sessions WHERE token_hash = ?"),
    purgeSessions: p("DELETE FROM staff_sessions WHERE expires_at < ?"),
    countFailures: p("SELECT COUNT(*) AS n FROM login_failures WHERE ip = ? AND at > ?"),
    addFailure: p("INSERT INTO login_failures (ip, at) VALUES (?, ?)"),
    clearFailures: p("DELETE FROM login_failures WHERE ip = ? OR at < ?"),
  };
  const plain = (row) => (row ? { ...row } : null);

  return {
    async getRequest(id) { return plain(s.getRequest.get(id)); },
    async getRequestBySession(sid) { return plain(s.getRequestBySession.get(sid)); },
    async insertRequest(r) {
      try {
        s.insertRequest.run(r.id, r.trip_id, r.places, r.name, r.email, r.phone, r.amount_cents, r.created_at, r.created_at);
        return true;
      } catch (e) {
        if (String(e.message).includes("UNIQUE")) return false;
        throw e;
      }
    },
    async refreshRequest(id, r) {
      return s.refreshRequest.run(r.trip_id, r.places, r.name, r.email, r.phone, r.amount_cents, r.updated_at, id).changes > 0;
    },
    // Marks the request paid/underpaid and inserts its passes in one transaction. Returns false if already paid.
    async settle(id, { status, paidCents, sessionId, email, places, at }, passes) {
      db.exec("BEGIN IMMEDIATE");
      try {
        const changed = s.markPaid.run(status, paidCents, sessionId, email, places, at, at, id).changes > 0;
        if (changed) for (const p of passes) s.insertPass.run(p.code, id, p.seat, p.passenger, at);
        db.exec("COMMIT");
        return changed;
      } catch (e) {
        db.exec("ROLLBACK");
        throw e;
      }
    },
    async passesFor(id) { return s.passesFor.all(id).map(plain); },
    async getPass(code) { return plain(s.getPass.get(code)); },
    async board(code, at) { return s.board.run(at, code).changes > 0; },
    async claimEvent(id, at) { return s.claimEvent.run(id, at).changes > 0; },
    async allRequests() { return s.allRequests.all().map(plain); },
    async allPasses() { return s.allPasses.all().map(plain); },
    async addSession(hash, exp) { s.purgeSessions.run(Date.now()); s.addSession.run(hash, exp); },
    async getSessionExpiry(hash) { return s.getSession.get(hash)?.expires_at ?? null; },
    async deleteSession(hash) { s.delSession.run(hash); },
    async countFailures(ip, since) { return Number(s.countFailures.get(ip, since).n); },
    async addFailure(ip, at) { s.addFailure.run(ip, at); },
    async clearFailures(ip, olderThan) { s.clearFailures.run(ip, olderThan); },
    async close() { db.close(); },
  };
}
