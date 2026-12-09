import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { sqliteStore } from "../store-sqlite.mjs";
import { postgresStore } from "../store-postgres.mjs";
import { createApp } from "../app.mjs";
import { signPayload } from "../stripe.mjs";
import { TRIPS } from "../trips.mjs";
import { signedNotification } from "../redsys.mjs";

const SECRET = "whsec_test_secret";
const PIN = "4821";
let server, base, store;

// Runs against SQLite by default; set TEST_DATABASE_URL to run the same suite against Postgres.
async function makeStore() {
  if (!process.env.TEST_DATABASE_URL) return sqliteStore(":memory:");
  const s = postgresStore(process.env.TEST_DATABASE_URL);
  await s.init();
  const { default: postgres } = await import("postgres");
  const sql = postgres(process.env.TEST_DATABASE_URL, { onnotice: () => {} });
  await sql`TRUNCATE binatna.passes, binatna.requests, binatna.stripe_events, binatna.staff_sessions, binatna.login_failures, binatna.stripe_payments`;
  await sql.end();
  return s;
}

before(async () => {
  store = await makeStore();
  server = createServer(createApp({ store, env: { STAFF_PIN: PIN, STRIPE_WEBHOOK_SECRET: SECRET } }));
  await new Promise((r) => server.listen(0, r));
  base = `http://localhost:${server.address().port}`;
});
after(async () => {
  server.close();
  await store.close();
});

const post = (path, body, headers = {}) =>
  fetch(base + path, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body) });

async function createRequest(over = {}) {
  const res = await post("/api/requests", {
    tripId: "village-de-noel", places: 2, name: "Marta Puig", email: "Marta@Example.com", phone: "+34 600 111 222", ...over,
  });
  return { res, body: await res.json() };
}

let evt = 0;
function webhook(session, { secret = SECRET, type = "checkout.session.completed" } = {}) {
  const raw = JSON.stringify({ id: `evt_${++evt}`, type, data: { object: session } });
  return fetch(base + "/api/stripe/webhook", {
    method: "POST",
    headers: { "content-type": "application/json", "stripe-signature": signPayload(raw, secret) },
    body: raw,
  });
}

test("health reports configuration", async () => {
  const body = await (await fetch(base + "/api/health")).json();
  assert.deepEqual(body, { ok: true, databaseConfigured: true, databaseReachable: true, settingsReachable: true, webhookConfigured: true, staffPinConfigured: true, emailConfigured: false });
});

test("client and server trip data match", () => {
  const src = readFileSync(new URL("../../src/data/trips.ts", import.meta.url), "utf8");
  for (const [id, t] of Object.entries(TRIPS)) {
    const block = src.slice(src.indexOf(`id: "${id}"`));
    const price = Number(block.match(/priceCents:\s*(\d+)/)[1]);
    assert.equal(price, t.priceCents, `price mismatch for ${id}`);
    // The ticket email prints these, so they must not drift from the catalogue either.
    for (const key of ["date", "departTime", "meetingPoint"]) {
      const value = block.match(new RegExp(`${key}:\\s*"([^"]+)"`))?.[1];
      assert.equal(value, t[key], `${key} mismatch for ${id}`);
    }
  }
});

test("request validation and server-side price", async () => {
  const bad = await post("/api/requests", { tripId: "nowhere", places: 99, name: "", email: "x", phone: "1" });
  assert.equal(bad.status, 400);
  const { errors } = await bad.json();
  assert.ok(errors.tripId && errors.places && errors.name && errors.email && errors.phone);

  const { res, body } = await createRequest({ amountCents: 1 });
  assert.equal(res.status, 201);
  assert.match(body.id, /^BN-[A-Z0-9]{6}$/);
  assert.equal(body.amountCents, 6180);
  assert.equal(body.status, "awaiting_payment");

  const refreshed = await (await post("/api/requests", { id: body.id, tripId: "village-de-noel", places: 3, name: "Marta Puig", email: "marta@example.com", phone: "+34600111222" })).json();
  assert.equal(refreshed.id, body.id);
  assert.equal(refreshed.amountCents, 9270);
});

test("webhook rejects missing or bad signatures", async () => {
  const raw = JSON.stringify({ id: "evt_x", type: "checkout.session.completed", data: { object: {} } });
  let res = await fetch(base + "/api/stripe/webhook", { method: "POST", body: raw });
  assert.equal(res.status, 400);
  res = await webhook({ client_reference_id: "BN-AAAAAA" }, { secret: "whsec_wrong" });
  assert.equal(res.status, 400);
  const stale = `t=${Math.floor(Date.now() / 1000) - 3600},v1=00`;
  res = await fetch(base + "/api/stripe/webhook", { method: "POST", headers: { "stripe-signature": stale }, body: raw });
  assert.equal(res.status, 400);
});

test("underpayment issues no passes", async () => {
  const { body } = await createRequest();
  const res = await webhook({ id: "cs_under", client_reference_id: body.id, amount_total: 3090, payment_status: "paid" });
  assert.equal(res.status, 200);
  const r = await (await fetch(`${base}/api/requests/${body.id}`)).json();
  assert.equal(r.status, "underpaid");
  assert.equal(r.passes.length, 0);
});

let paidRequest, passCode;
test("full payment issues one pass per place, idempotently", async () => {
  const { body } = await createRequest();
  const session = { id: "cs_paid", client_reference_id: body.id, amount_total: 6180, payment_status: "paid", customer_details: { email: "pay@example.com" } };
  assert.equal((await webhook(session)).status, 200);
  assert.equal((await webhook(session)).status, 200); // Stripe retry with a new event id
  const r = await (await fetch(`${base}/api/requests/${body.id}`)).json();
  assert.equal(r.status, "paid");
  assert.equal(r.paidCents, 6180);
  assert.equal(r.passes.length, 2);
  assert.notEqual(r.passes[0].code, r.passes[1].code);
  paidRequest = r;
  passCode = r.passes[0].code;
});

test("post-payment lookup by session or reference + email", async () => {
  let res = await post("/api/requests/lookup", { sessionId: "cs_paid", email: "marta@example.com" });
  assert.equal(res.status, 200);
  assert.equal((await res.json()).passes.length, 2);
  res = await post("/api/requests/lookup", { reference: paidRequest.id.toLowerCase(), email: "PAY@example.com" });
  assert.equal(res.status, 200);
  res = await post("/api/requests/lookup", { reference: paidRequest.id, email: "someone@else.com" });
  assert.equal(res.status, 404);
  res = await post("/api/requests/lookup", { sessionId: "cs_unknown", email: "marta@example.com" });
  assert.equal((await res.json()).error, "pending");
});

test("pass details and boarding with the staff PIN", async () => {
  const pass = await (await fetch(`${base}/api/passes/${passCode}`)).json();
  assert.equal(pass.valid, true);
  assert.equal(pass.tripId, "village-de-noel");
  assert.equal(pass.boardedAt, null);

  let res = await post(`/api/passes/${passCode}/board`, {});
  assert.equal(res.status, 401);
  res = await post(`/api/passes/${passCode}/board`, {}, { "x-staff-pin": "0000" });
  assert.equal(res.status, 401);
  res = await post(`/api/passes/${passCode}/board`, {}, { "x-staff-pin": PIN });
  assert.equal(res.status, 200);
  res = await post(`/api/passes/${passCode}/board`, {}, { "x-staff-pin": PIN });
  assert.equal(res.status, 409);
  assert.equal((await res.json()).error, "already_boarded");
  res = await post(`/api/passes/ZZZZZZZZZZ/board`, {}, { "x-staff-pin": PIN });
  assert.equal(res.status, 404);
});

test("staff session gates the booking desk", async () => {
  let res = await fetch(base + "/api/staff/requests");
  assert.equal(res.status, 401);
  res = await post("/api/staff/login", { pin: PIN });
  assert.equal(res.status, 200);
  const cookie = res.headers.get("set-cookie");
  assert.match(cookie, /bn_staff=.+; Path=\/; HttpOnly; SameSite=Lax; Max-Age=43200/);
  const jar = cookie.split(";")[0];
  assert.equal((await (await fetch(base + "/api/staff/session", { headers: { cookie: jar } })).json()).authenticated, true);
  res = await fetch(base + "/api/staff/requests", { headers: { cookie: jar } });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("cache-control"), "no-store");
  const { requests } = await res.json();
  assert.ok(requests.some((r) => r.id === paidRequest.id && r.passes.length === 2 && r.passes[0].boardedAt));
  await post("/api/staff/logout", {}, { cookie: jar });
  res = await fetch(base + "/api/staff/requests", { headers: { cookie: jar } });
  assert.equal(res.status, 401);
});

test("wrong PINs are throttled after 8 failures", async () => {
  for (let i = 0; i < 8; i++) assert.equal((await post("/api/staff/login", { pin: "nope" })).status, 401);
  assert.equal((await post("/api/staff/login", { pin: "nope" })).status, 429);
  assert.equal((await post("/api/staff/login", { pin: PIN })).status, 429);
});

test("webhook answers 503 when no secret is configured", async () => {
  const s = createServer(createApp({ store, env: {} }));
  await new Promise((r) => s.listen(0, r));
  const res = await fetch(`http://localhost:${s.address().port}/api/stripe/webhook`, { method: "POST", body: "{}" });
  assert.equal(res.status, 503);
  s.close();
});

test("sold count adds up paid places per trip", async () => {
  const before = await (await fetch(`${base}/api/trips/village-de-noel/sold`)).json();
  const { body } = await createRequest({ tripId: "village-de-noel", places: 3 });
  await createRequest({ tripId: "village-de-noel", places: 4 }); // unpaid: not counted
  await webhook({ id: "cs_sold", client_reference_id: body.id, amount_total: 9270, payment_status: "paid" });
  const after = await (await fetch(`${base}/api/trips/village-de-noel/sold`)).json();
  assert.equal(after.paidPlaces - before.paidPlaces, 3);
  assert.equal((await fetch(`${base}/api/trips/nowhere/sold`)).status, 404);
});

test("plain payment link: webhook records the payment, the form claims it once", async () => {
  const session = { id: "cs_plain", amount_total: 6180, payment_status: "paid", customer_details: { email: "Ana@Example.com" } };
  const w = await (await webhook(session)).json();
  assert.equal(w.status, "recorded");
  const claim = (b) => post("/api/passes/claim", { tripId: "village-de-noel", name: "Ana Soler", email: "ana@example.com", ...b });

  assert.equal((await claim({ sessionId: "cs_unknown" })).status, 404); // webhook not in yet
  assert.equal((await claim({ sessionId: "cs_plain", email: "other@example.com" })).status, 404);
  assert.equal((await claim({ sessionId: "cs_plain", tripId: "montserrat" })).status, 400); // trip no longer on sale
  const first = await claim({ sessionId: "cs_plain" });
  assert.equal(first.status, 201);
  const r = await first.json();
  assert.equal(r.status, "paid");
  assert.equal(r.places, 1); // one ticket per payment
  assert.equal(r.passes.length, 1);
  const again = await (await claim({ sessionId: "cs_plain" })).json();
  assert.equal(again.id, r.id);
  assert.deepEqual(again.passes.map((p) => p.code), r.passes.map((p) => p.code));
  assert.equal((await fetch(`${base}/api/passes/${r.passes[0].code}`)).status, 200);
});

test("plain payment link without session id falls back to the Stripe email", async () => {
  await webhook({ id: "cs_mail", amount_total: 3090, payment_status: "paid", customer_details: { email: "leo@example.com" } });
  const res = await post("/api/passes/claim", { tripId: "village-de-noel", name: "Leo Vidal", email: "leo@example.com" });
  assert.equal(res.status, 201);
  assert.equal((await res.json()).passes.length, 1);
  const none = await post("/api/passes/claim", { tripId: "village-de-noel", name: "Leo Vidal", email: "leo@example.com" });
  assert.equal(none.status, 404); // that payment is already used
});

test("paid passes are emailed to the customer, once per payment", async (t) => {
  const sent = [];
  const mailer = { async send(m) { sent.push(m); } };
  const s = createServer(createApp({ store, env: { STRIPE_WEBHOOK_SECRET: SECRET }, mailer }));
  await new Promise((r) => s.listen(0, r));
  t.after(() => s.close());
  const b2 = `http://localhost:${s.address().port}`;
  const created = await (await fetch(b2 + "/api/requests", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ tripId: "village-de-noel", places: 2, name: "Núria Costa", email: "nuria@example.com", phone: "+34600333444" }),
  })).json();
  const raw = JSON.stringify({
    id: "evt_mailer", type: "checkout.session.completed",
    data: { object: { id: "cs_mailer", client_reference_id: created.id, amount_total: 6180, payment_status: "paid" } },
  });
  const webhookTo = () => fetch(b2 + "/api/stripe/webhook", { method: "POST", headers: { "stripe-signature": signPayload(raw, SECRET) }, body: raw });
  assert.equal((await webhookTo()).status, 200);
  assert.equal((await webhookTo()).status, 200); // Stripe retry must not send a second email
  assert.equal(sent.length, 1);
  assert.equal(sent[0].to, "nuria@example.com");
  assert.match(sent[0].subject, /Tus billetes/);
  assert.match(sent[0].subject, /NOËL/);
  assert.match(sent[0].html, /12 de diciembre de 2026/);

  const { passes } = await (await fetch(`${b2}/api/requests/${created.id}`)).json();
  assert.equal(passes.length, 2);
  for (const p of passes) {
    assert.ok(sent[0].html.includes(p.code), "the email carries every pass code");
    assert.ok(sent[0].text.includes(`${b2}/pass/${p.code}`), "the email links every pass");
  }

  // Reloading the post-payment form opens the same passes and does not email again.
  const claim = await (await fetch(b2 + "/api/passes/claim", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ sessionId: "cs_mailer", tripId: "village-de-noel", name: "Núria Costa", email: "nuria@example.com" }),
  })).json();
  assert.equal(claim.id, created.id);
  assert.equal(sent.length, 1);
});

test("a failed or missing mailer never blocks the ticket", async (t) => {
  const claim = (origin, body) => fetch(origin + "/api/passes/claim", {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
  });

  const boom = createServer(createApp({ store, env: {}, mailer: { async send() { throw new Error("resend 500"); } } }));
  await new Promise((r) => boom.listen(0, r));
  t.after(() => boom.close());
  const b3 = `http://localhost:${boom.address().port}`;
  const failed = await claim(b3, { tripId: "village-de-noel", name: "Pau Roca", email: "pau@example.com", sessionId: "cs_test_mailfail" });
  assert.equal(failed.status, 201);
  const failedBody = await failed.json();
  assert.equal(failedBody.passes.length, 1);
  assert.equal(failedBody.emailSent, false);

  const plain = createServer(createApp({ store, env: {} }));
  await new Promise((r) => plain.listen(0, r));
  t.after(() => plain.close());
  const b4 = `http://localhost:${plain.address().port}`;
  const noMailer = await (await claim(b4, { tripId: "village-de-noel", name: "Pau Roca", email: "pau2@example.com", sessionId: "cs_test_nomailer" })).json();
  assert.equal(noMailer.passes.length, 1);
  assert.equal(noMailer.emailSent, null); // nothing attempted, nothing claimed about it
});

test("without a webhook secret each Stripe payment gives exactly one ticket, once", async () => {
  const s2 = createServer(createApp({ store, env: { STAFF_PIN: PIN } }));
  await new Promise((r) => s2.listen(0, r));
  const b2 = `http://localhost:${s2.address().port}`;
  const claim = (b) => fetch(b2 + "/api/passes/claim", { method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ tripId: "village-de-noel", name: "Joan Mas", email: "joan@example.com", places: 3, sessionId: "cs_test_open1", ...b }) });
  assert.equal((await claim({ sessionId: "" })).status, 400); // opened without paying
  assert.equal((await claim({ sessionId: "made-up" })).status, 400);
  const res = await claim();
  assert.equal(res.status, 201);
  const r = await res.json();
  assert.equal(r.passes.length, 1); // asking for 3 places still gives one ticket
  assert.equal(r.status, "paid");
  const again = await (await claim()).json(); // reloading the form with the same Stripe session
  assert.equal(again.id, r.id);
  assert.equal(again.passes[0].code, r.passes[0].code);
  assert.equal((await claim({ email: "someone@else.com" })).status, 404); // same payment, another person
  s2.close();
});

test("staff store integration keys, and they apply without a redeploy", async (t) => {
  // A session straight in the store: the PIN login is throttled by the test above, on purpose.
  const token = "test-staff-session";
  await store.addSession(createHash("sha256").update(token).digest("hex"), Date.now() + 60_000);
  const jar = `bn_staff=${token}`;
  const key = (list, name) => list.find((i) => i.name === name);
  const listNow = async () => (await (await fetch(base + "/api/staff/integrations", { headers: { cookie: jar } })).json()).integrations;

  assert.equal((await fetch(base + "/api/staff/integrations")).status, 401); // no session, no keys
  let list = await listNow();
  assert.equal(key(list, "RESEND_API_KEY").configured, false);

  let res = await post("/api/staff/integrations", { name: "RESEND_API_KEY", value: "re_test_secret_value" }, { cookie: jar });
  assert.equal(res.status, 200);
  const saved = key((await res.json()).integrations, "RESEND_API_KEY");
  assert.equal(saved.configured, true);
  assert.equal(saved.source, "db");
  assert.ok(!JSON.stringify(saved).includes("re_test_secret_value"), "the saved value never comes back");
  assert.ok(!JSON.stringify(await listNow()).includes("re_test_secret_value"));

  // Only the names the app actually reads can be written.
  assert.equal((await post("/api/staff/integrations", { name: "PATH", value: "/tmp" }, { cookie: jar })).status, 400);
  // Health picks the stored key up immediately.
  assert.equal((await (await fetch(base + "/api/health")).json()).emailConfigured, true);

  // The ticket email is sent with the stored key, from the stored setup, with no env at all.
  const calls = [];
  const mailFetch = async (url, init) => {
    calls.push({ url, authorization: init.headers.authorization, body: JSON.parse(init.body) });
    return { ok: true, json: async () => ({ id: "em_1" }) };
  };
  const mailerApp = createServer(createApp({ store, env: {}, mailFetch }));
  await new Promise((r) => mailerApp.listen(0, r));
  t.after(() => mailerApp.close());
  const b2 = `http://localhost:${mailerApp.address().port}`;
  const claim = await (await fetch(b2 + "/api/passes/claim", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ tripId: "village-de-noel", name: "Iris Pou", email: "iris@example.com", sessionId: "cs_test_dbsettings" }),
  })).json();
  assert.equal(claim.emailSent, true);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].authorization, "Bearer re_test_secret_value");
  assert.equal(calls[0].body.to[0], "iris@example.com");
  assert.ok(calls[0].body.html.includes(claim.passes[0].code));

  // A stored Stripe secret verifies webhooks even when the environment has no secret.
  await post("/api/staff/integrations", { name: "STRIPE_WEBHOOK_SECRET", value: "whsec_from_dashboard" }, { cookie: jar });
  const hookApp = createServer(createApp({ store, env: {} }));
  await new Promise((r) => hookApp.listen(0, r));
  t.after(() => hookApp.close());
  const raw = JSON.stringify({ id: "evt_dbs", type: "checkout.session.completed", data: { object: {} } });
  const hooked = await fetch(`http://localhost:${hookApp.address().port}/api/stripe/webhook`, {
    method: "POST", headers: { "stripe-signature": signPayload(raw, "whsec_from_dashboard") }, body: raw,
  });
  assert.equal(hooked.status, 200);
  assert.equal((await (await fetch(base + "/api/health")).json()).webhookConfigured, true);

  // Clearing an entry falls back to the environment variables again.
  await post("/api/staff/integrations", { name: "RESEND_API_KEY", value: "" }, { cookie: jar });
  await post("/api/staff/integrations", { name: "STRIPE_WEBHOOK_SECRET", value: "" }, { cookie: jar });
  list = await listNow();
  assert.equal(key(list, "RESEND_API_KEY").configured, false);
  assert.equal(key(list, "RESEND_API_KEY").source, null);
  const health = await (await fetch(base + "/api/health")).json();
  assert.equal(health.emailConfigured, false);
  assert.equal(health.webhookConfigured, true); // still the env secret this suite runs with
});

test("checkout: 30 € per place plus the 3% bank fee, and passes issued on return", async (t) => {
  const calls = [];
  const sessions = new Map();
  const stripeFetch = async (url, init) => {
    calls.push({ url, init });
    if (init.method === "POST") {
      const p = new URLSearchParams(init.body);
      const s = { id: "cs_test_noel1", url: "https://checkout.stripe.com/c/pay/cs_test_noel1", client_reference_id: p.get("client_reference_id"),
        amount_total: Number(p.get("line_items[0][price_data][unit_amount]")) * Number(p.get("line_items[0][quantity]")) + Number(p.get("line_items[1][price_data][unit_amount]")),
        payment_status: "unpaid", customer_details: { email: "eva@example.com" } };
      sessions.set(s.id, s);
      return new Response(JSON.stringify(s), { status: 200 });
    }
    const id = decodeURIComponent(url.split("/").pop());
    return new Response(JSON.stringify(sessions.get(id)), { status: 200 });
  };
  const s = createServer(createApp({ store, env: { STRIPE_SECRET_KEY: "sk_test_x" }, stripeFetch }));
  await new Promise((r) => s.listen(0, r));
  t.after(() => s.close());
  const b2 = `http://localhost:${s.address().port}`;
  const created = await (await fetch(b2 + "/api/requests", { method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ tripId: "village-de-noel", places: 1, name: "Eva Martí", email: "eva@example.com", phone: "+34600999888" }) })).json();
  assert.deepEqual(created.breakdown, { priceCents: 4000, nowPerPlaceCents: 3000, baseCents: 3000, feeCents: 90, totalCents: 3090, laterCents: 1000 });
  assert.equal(created.amountCents, 3090);

  const co = await (await fetch(`${b2}/api/requests/${created.id}/checkout`, { method: "POST" })).json();
  assert.equal(co.url, "https://checkout.stripe.com/c/pay/cs_test_noel1");
  const sent = new URLSearchParams(calls[0].init.body);
  assert.equal(calls[0].init.headers.authorization, "Bearer sk_test_x");
  assert.equal(sent.get("line_items[0][price_data][unit_amount]"), "3000");
  assert.equal(sent.get("line_items[1][price_data][unit_amount]"), "90");
  assert.equal(sent.get("line_items[1][price_data][product_data][name]"), "Gastos bancarios (3%)");
  assert.equal(sent.get("client_reference_id"), created.id);

  // Not paid yet: no passes.
  const pending = await fetch(`${b2}/api/requests/${created.id}/confirm`, { method: "POST", body: JSON.stringify({ sessionId: "cs_test_noel1" }) });
  assert.equal(pending.status, 202);
  sessions.get("cs_test_noel1").payment_status = "paid";
  const done = await (await fetch(`${b2}/api/requests/${created.id}/confirm`, { method: "POST", body: JSON.stringify({ sessionId: "cs_test_noel1" }) })).json();
  assert.equal(done.status, "paid");
  assert.equal(done.paidCents, 3090);
  assert.equal(done.passes.length, 1);
  // A second return (refresh) does not issue more passes.
  const again = await (await fetch(`${b2}/api/requests/${created.id}/confirm`, { method: "POST", body: JSON.stringify({ sessionId: "cs_test_noel1" }) })).json();
  assert.equal(again.passes.length, 1);
});

test("checkout without a Stripe key answers 503 with a message", async () => {
  const { body } = await createRequest();
  const res = await post(`/api/requests/${body.id}/checkout`, {});
  assert.equal(res.status, 503);
  assert.match((await res.json()).message, /WhatsApp/);
});

test("archived trips cannot be booked", async () => {
  const { res } = await createRequest({ tripId: "andorra" });
  assert.equal(res.status, 400);
});

test("redsys: signed form for the exact total, notification issues the passes once", async (t) => {
  const KEY = "sq7HjrUOBfKmC576ILgskD5srU870gJ7"; // Redsys public sandbox key
  const s = createServer(createApp({ store, env: { REDSYS_MERCHANT_CODE: "999008881", REDSYS_TERMINAL: "1", REDSYS_SECRET_KEY: KEY } }));
  await new Promise((r) => s.listen(0, r));
  t.after(() => s.close());
  const b2 = `http://localhost:${s.address().port}`;
  const created = await (await fetch(b2 + "/api/requests", { method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ tripId: "village-de-noel", places: 2, name: "Sara Ruiz", email: "sara@example.com", phone: "+34600777666" }) })).json();
  const co = await (await fetch(`${b2}/api/requests/${created.id}/checkout`, { method: "POST" })).json();
  assert.equal(co.provider, "redsys");
  assert.equal(co.url, "https://sis-t.redsys.es:25443/sis/realizarPago");
  const params = JSON.parse(Buffer.from(co.fields.Ds_MerchantParameters, "base64").toString());
  assert.equal(params.DS_MERCHANT_AMOUNT, "6180");
  assert.equal(params.DS_MERCHANT_ORDER.slice(4), created.id.slice(3));
  const order = params.DS_MERCHANT_ORDER;

  const notify = (msg) => fetch(`${b2}/api/redsys/notification`, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(msg).toString() });
  assert.equal((await notify({ ...signedNotification(KEY, { order, amountCents: 6180 }), Ds_Signature: "AAAA" })).status, 400);
  const declined = await (await notify(signedNotification(KEY, { order, amountCents: 6180, response: "0190" }))).json();
  assert.equal(declined.status, "declined");
  assert.equal((await (await fetch(`${b2}/api/requests/${created.id}`)).json()).status, "awaiting_payment");

  assert.equal((await notify(signedNotification(KEY, { order, amountCents: 6180 }))).status, 200);
  assert.equal((await notify(signedNotification(KEY, { order, amountCents: 6180 }))).status, 200); // retry
  const paid = await (await fetch(`${b2}/api/requests/${created.id}/confirm`, { method: "POST", body: "{}" })).json();
  assert.equal(paid.status, "paid");
  assert.equal(paid.paidCents, 6180);
  assert.equal(paid.passes.length, 2);
});
