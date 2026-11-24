-- Optional: the API creates these on first request. Run in the Supabase SQL editor to create them up front.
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
-- Payments from plain Stripe links (no booking reference), claimed on the pass form.
CREATE TABLE IF NOT EXISTS binatna.stripe_payments (
  session_id text PRIMARY KEY, amount_cents integer NOT NULL, email text, created_at text NOT NULL, request_id text
);
ALTER TABLE binatna.stripe_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE binatna.requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE binatna.passes ENABLE ROW LEVEL SECURITY;
ALTER TABLE binatna.stripe_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE binatna.staff_sessions ENABLE ROW LEVEL SECURITY;
-- Server-side keys set from /dashboard/integrations (they win over the same environment variable).
CREATE TABLE IF NOT EXISTS binatna.settings (name text PRIMARY KEY, value text NOT NULL, updated_at text NOT NULL);
ALTER TABLE binatna.settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE binatna.login_failures ENABLE ROW LEVEL SECURITY;
