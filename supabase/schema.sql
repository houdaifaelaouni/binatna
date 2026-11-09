-- Optional: the API creates these on first request. Run in the Supabase SQL editor to create them up front.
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
