import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";

export function openDb(path = process.env.DB_PATH || ".data/tripcelona.db") {
  if (path !== ":memory:") mkdirSync(dirname(resolve(path)), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS requests (
      id TEXT PRIMARY KEY,
      trip_id TEXT NOT NULL,
      places INTEGER NOT NULL,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      amount_cents INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'awaiting_payment',
      paid_cents INTEGER,
      stripe_session_id TEXT UNIQUE,
      stripe_email TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      paid_at TEXT
    );
    CREATE TABLE IF NOT EXISTS passes (
      code TEXT PRIMARY KEY,
      request_id TEXT NOT NULL REFERENCES requests(id),
      seat INTEGER NOT NULL,
      passenger TEXT NOT NULL,
      issued_at TEXT NOT NULL,
      boarded_at TEXT,
      UNIQUE (request_id, seat)
    );
    CREATE TABLE IF NOT EXISTS stripe_events (
      id TEXT PRIMARY KEY,
      received_at TEXT NOT NULL
    );
  `);
  return db;
}
