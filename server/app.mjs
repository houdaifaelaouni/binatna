import { createReadStream, existsSync, statSync } from "node:fs";
import { extname, join, normalize, resolve } from "node:path";
import { randomBytes, timingSafeEqual, createHash } from "node:crypto";
import { getTrip, quoteCents, breakdown, MAX_PLACES } from "./trips.mjs";
import { verifyStripeSignature } from "./stripe.mjs";
import { createMailer, ticketEmail } from "./email.mjs";
import { INTEGRATIONS } from "./integrations.mjs";
import { REDSYS_URL, orderFor, requestIdFor, paymentForm, verifyMessage } from "./redsys.mjs";

const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const LOGIN_WINDOW_MS = 10 * 60 * 1000;
const LOGIN_MAX_FAILURES = 8;
const MAX_BODY = 1024 * 1024;

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon",
  ".json": "application/json",
  ".webmanifest": "application/manifest+json",
  ".woff2": "font/woff2",
};

const now = () => new Date().toISOString();
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I

function randomCode(len) {
  const bytes = randomBytes(len);
  let out = "";
  for (let i = 0; i < len; i++) out += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  return out;
}

function safeEqual(a, b) {
  const ha = createHash("sha256").update(String(a)).digest();
  const hb = createHash("sha256").update(String(b)).digest();
  return timingSafeEqual(ha, hb);
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const REQ_ID_RE = /^BN-[A-Z0-9]{6}$/;
const PASS_RE = /^[A-Z0-9]{10}$/;

function clean(s, max) {
  return typeof s === "string" ? s.trim().slice(0, max) : "";
}

export function createApp({ store, env = process.env, staticDir = null, mailer, mailFetch, stripeFetch }) {
  const staffPin = env.STAFF_PIN || "";
  const secureCookie = env.NODE_ENV === "production" || !!env.VERCEL;
  const trustProxy = !!env.VERCEL || env.TRUST_PROXY === "1";
  const hashToken = (t) => createHash("sha256").update(t).digest("hex");

  function publicPass(p) {
    return { code: p.code, seat: p.seat, passenger: p.passenger, issuedAt: p.issued_at, boardedAt: p.boarded_at };
  }

  async function publicRequest(r, passes) {
    passes ??= await store.passesFor(r.id);
    return {
      id: r.id,
      tripId: r.trip_id,
      tripTitle: getTrip(r.trip_id)?.title ?? r.trip_id,
      places: r.places,
      name: r.name,
      amountCents: r.amount_cents,
      breakdown: breakdown(r.trip_id, r.places),
      paidCents: r.paid_cents,
      status: r.status,
      createdAt: r.created_at,
      paidAt: r.paid_at,
      passes: passes.map(publicPass),
    };
  }

  function newPasses(req, places) {
    const out = [];
    const used = new Set();
    for (let seat = 1; seat <= places; seat++) {
      let code;
      do code = randomCode(10); while (used.has(code));
      used.add(code);
      out.push({ code, seat, passenger: seat === 1 ? req.name : `${req.name} +${seat - 1}` });
    }
    return out;
  }

  // ---- Stripe webhook --------------------------------------------------
  async function handleCheckoutCompleted(session, httpReq) {
    const ref = typeof session.client_reference_id === "string" ? session.client_reference_id.trim().toUpperCase() : "";
    const booking = REQ_ID_RE.test(ref) ? await store.getRequest(ref) : null;
    if (session.payment_status && session.payment_status !== "paid") return { handled: false, reason: "not_paid" };
    if (!booking) {
      // A plain payment link with no booking reference: keep the payment so the customer can claim it on the pass form.
      if (typeof session.id !== "string" || !session.id) return { handled: false, reason: "no_session_id" };
      const email = clean(session.customer_details?.email ?? session.customer_email ?? "", 200).toLowerCase() || null;
      await store.recordPayment({ sessionId: session.id, amountCents: Number(session.amount_total) || 0, email, at: now() });
      return { handled: true, status: "recorded" };
    }
    if (booking.status === "paid") return { handled: true, reason: "already_paid" };

    const trip = getTrip(booking.trip_id);
    // A stored request can point at a departure that was renamed or removed: answer 200 instead of
    // throwing, or Stripe retries the webhook for days.
    if (!trip) return { handled: false, reason: "unknown_trip" };
    const expected = quoteCents(booking.trip_id, booking.places);
    const paid = Number(session.amount_total) || 0;
    const email = clean(session.customer_details?.email ?? session.customer_email ?? "", 200).toLowerCase() || null;
    const base = { paidCents: paid, sessionId: typeof session.id === "string" ? session.id : null, email, at: now() };

    if (paid < expected) {
      await store.settle(booking.id, { ...base, status: "underpaid", places: booking.places }, []);
      return { handled: true, status: "underpaid" };
    }
    // A customer who raised the quantity on Stripe paid for extra places: honour them, capped.
    const places = Math.min(MAX_PLACES, Math.max(booking.places, Math.floor(paid / quoteCents(booking.trip_id, 1))));
    const passes = newPasses(booking, places);
    const changed = await store.settle(booking.id, { ...base, status: "paid", places }, passes);
    if (!changed) return { handled: true, status: "paid", reason: "already_paid" };
    // Only the call that actually issued the passes emails them, so Stripe retries stay silent.
    await emailPasses(httpReq, { request: { ...booking, places, paid_cents: paid }, passes });
    return { handled: true, status: "paid" };
  }

  // ---- helpers ---------------------------------------------------------
  function send(res, status, body, headers = {}) {
    const data = JSON.stringify(body);
    res.writeHead(status, {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      ...headers,
    });
    res.end(data);
  }

  function readBody(req) {
    if (Buffer.isBuffer(req.rawBody)) return Promise.resolve(req.rawBody);
    return new Promise((resolveBody, reject) => {
      const chunks = [];
      let size = 0;
      req.on("data", (c) => {
        size += c.length;
        if (size > MAX_BODY) {
          reject(Object.assign(new Error("too large"), { status: 413 }));
          req.destroy();
        } else chunks.push(c);
      });
      req.on("end", () => resolveBody(Buffer.concat(chunks)));
      req.on("error", reject);
    });
  }

  async function readJson(req) {
    const raw = await readBody(req);
    try {
      return raw.length ? JSON.parse(raw.toString("utf8")) : {};
    } catch {
      throw Object.assign(new Error("invalid json"), { status: 400 });
    }
  }

  function cookies(req) {
    const out = {};
    for (const part of (req.headers.cookie || "").split(";")) {
      const i = part.indexOf("=");
      if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
    }
    return out;
  }

  async function hasSession(req) {
    const token = cookies(req).bn_staff;
    if (!token) return false;
    const exp = await store.getSessionExpiry(hashToken(token));
    return !!exp && exp > Date.now();
  }

  // A key saved in /dashboard/integrations (database) wins over the same environment variable, so the
  // owner can rotate it without a redeploy. Environment variables stay the fallback.
  async function setting(name) {
    try {
      const row = store.getSetting ? await store.getSetting(name) : null;
      if (row?.value) return row.value;
    } catch (e) {
      console.error("setting read failed:", name, e.message);
    }
    return env[name] || "";
  }

  // Resend is optional: with no API key (or an injected mailer) passes are simply not emailed.
  async function mailerNow() {
    if (mailer) return mailer;
    const apiKey = await setting("RESEND_API_KEY");
    if (!apiKey) return null;
    return createMailer({ RESEND_API_KEY: apiKey, EMAIL_FROM: await setting("EMAIL_FROM") }, mailFetch ?? globalThis.fetch);
  }

  async function listIntegrations() {
    const saved = new Map();
    try {
      for (const row of (await store.allSettings?.()) ?? []) saved.set(row.name, row);
    } catch (e) {
      console.error("settings read failed:", e.message);
    }
    return INTEGRATIONS.map((i) => {
      const row = saved.get(i.name);
      const fromEnv = Boolean(env[i.name]);
      return {
        name: i.name,
        label: i.label,
        help: i.help,
        url: i.url ?? null,
        secret: Boolean(i.secret),
        // Never send a stored value back to the browser, only whether one is there and where from.
        configured: Boolean(row?.value || fromEnv),
        source: row?.value ? "db" : fromEnv ? "env" : null,
        updatedAt: row?.updated_at ?? null,
      };
    });
  }

  function publicOrigin(req) {
    const host = String(req.headers["x-forwarded-host"] || req.headers.host || "").split(",")[0].trim();
    if (!host) return env.APP_URL || "";
    const proto = String(req.headers["x-forwarded-proto"] || "").split(",")[0].trim()
      || (/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host) ? "http" : "https");
    return `${proto}://${host}`;
  }

  // Emails the boarding passes. true = Resend accepted it, false = it could not be sent,
  // null = no mailer configured. A failed send never fails the booking.
  async function emailPasses(req, { request, passes, to }) {
    const email = to || request.email;
    if (!passes.length || !email) return false;
    const mail = await mailerNow();
    if (!mail) return null;
    try {
      const message = ticketEmail({ request, trip: getTrip(request.trip_id), passes, origin: env.APP_URL || publicOrigin(req) });
      await mail.send({ to: email, ...message });
      return true;
    } catch (e) {
      console.error("ticket email failed:", e.message);
      return false;
    }
  }

  function clientIp(req) {
    if (trustProxy) {
      const fwd = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim();
      if (fwd) return fwd;
    }
    return req.socket?.remoteAddress || "unknown";
  }

  function cookieHeader(value, maxAge) {
    return `bn_staff=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secureCookie ? "; Secure" : ""}`;
  }

  // ---- Stripe Checkout (server-side, with the secret key) ---------------
  // The secret key lives in /dashboard/integrations (database) or STRIPE_SECRET_KEY. It never reaches the browser.
  async function stripeApi(method, path, params) {
    const key = await setting("STRIPE_SECRET_KEY");
    if (!key) throw Object.assign(new Error("stripe_not_configured"), { status: 503 });
    const body = params ? new URLSearchParams(params).toString() : undefined;
    const res = await (stripeFetch ?? globalThis.fetch)(`https://api.stripe.com/v1${path}`, {
      method,
      headers: { authorization: `Bearer ${key}`, ...(body ? { "content-type": "application/x-www-form-urlencoded" } : {}) },
      body,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      console.error("stripe error:", res.status, data?.error?.message);
      throw Object.assign(new Error("stripe_error"), { status: 502 });
    }
    return data;
  }

  async function createCheckout(req, booking) {
    const trip = getTrip(booking.trip_id);
    const b = breakdown(booking.trip_id, booking.places);
    const origin = env.APP_URL || publicOrigin(req);
    const params = {
      mode: "payment",
      locale: "es",
      client_reference_id: booking.id,
      customer_email: booking.email,
      success_url: `${origin}/paid?r=${booking.id}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/pay?r=${booking.id}`,
      "metadata[request_id]": booking.id,
      "payment_intent_data[description]": `${booking.id} · ${trip.title}`,
      "payment_intent_data[metadata][request_id]": booking.id,
      "line_items[0][quantity]": String(booking.places),
      "line_items[0][price_data][currency]": "eur",
      "line_items[0][price_data][unit_amount]": String(b.nowPerPlaceCents),
      "line_items[0][price_data][product_data][name]": `Plaza · ${trip.title}`,
      "line_items[0][price_data][product_data][description]": `Reserva ${booking.id}`,
    };
    if (b.feeCents) {
      Object.assign(params, {
        "line_items[1][quantity]": "1",
        "line_items[1][price_data][currency]": "eur",
        "line_items[1][price_data][unit_amount]": String(b.feeCents),
        "line_items[1][price_data][product_data][name]": "Gastos bancarios (3%)",
      });
    }
    return stripeApi("POST", "/checkout/sessions", params);
  }

  // ---- Redsys (the bank's card terminal) ---------------------------------
  async function redsysCreds() {
    const [merchantCode, terminal, secretKey, mode] = await Promise.all(
      ["REDSYS_MERCHANT_CODE", "REDSYS_TERMINAL", "REDSYS_SECRET_KEY", "REDSYS_ENV"].map((n) => setting(n)));
    if (!merchantCode || !secretKey) return null;
    return { merchantCode, terminal: terminal || "1", secretKey, live: mode.trim().toLowerCase() === "live" };
  }

  async function redsysCheckout(req, booking, creds) {
    const trip = getTrip(booking.trip_id);
    const origin = env.APP_URL || publicOrigin(req);
    const fields = paymentForm(creds, {
      order: orderFor(booking.id),
      amountCents: booking.amount_cents,
      description: `${booking.id} · ${booking.places} plaza${booking.places > 1 ? "s" : ""} · ${trip.title}`,
      holder: booking.name,
      notificationUrl: `${origin}/api/redsys/notification`,
      okUrl: `${origin}/paid?r=${booking.id}`,
      koUrl: `${origin}/pay?r=${booking.id}&ko=1`,
    });
    return { provider: "redsys", url: creds.live ? REDSYS_URL.live : REDSYS_URL.test, fields };
  }

  // A verified, authorised Redsys message (notification or the URLOK parameters) settles the booking.
  async function applyRedsys(message, httpReq) {
    const creds = await redsysCreds();
    if (!creds) return { handled: false, reason: "redsys_not_configured" };
    const v = verifyMessage(creds.secretKey, message);
    if (!v) return { handled: false, reason: "bad_signature" };
    if (!v.authorized) return { handled: true, status: "declined", response: v.response };
    return handleCheckoutCompleted({
      id: `rs_${v.order}`,
      client_reference_id: requestIdFor(v.order),
      amount_total: v.amountCents ?? 0,
      payment_status: "paid",
    }, httpReq);
  }

  // ---- routes ----------------------------------------------------------
  async function api(req, res, url) {
    const path = url.pathname;
    const method = req.method;

    if (path === "/api/health" && method === "GET") {
      let databaseReachable = true;
      try {
        await store.init?.();
      } catch (e) {
        databaseReachable = false;
        console.error("database check failed:", e.code || "", e.message);
      }
      // Proves the settings table the integrations page writes to exists in this database.
      let settingsReachable = databaseReachable;
      if (databaseReachable) {
        try {
          await store.allSettings?.();
        } catch (e) {
          settingsReachable = false;
          console.error("settings check failed:", e.code || "", e.message);
        }
      }
      const [webhookConfigured, emailConfigured] = [Boolean(await setting("STRIPE_WEBHOOK_SECRET")), Boolean(await setting("RESEND_API_KEY"))];
      return send(res, databaseReachable ? 200 : 503, { ok: databaseReachable, databaseConfigured: true, databaseReachable, settingsReachable, webhookConfigured, staffPinConfigured: !!staffPin, emailConfigured });
    }

    if (path === "/api/requests" && method === "POST") {
      const b = await readJson(req);
      const tripId = clean(b.tripId, 40);
      const trip = getTrip(tripId);
      const places = Number(b.places);
      const name = clean(b.name, 80);
      const email = clean(b.email, 200).toLowerCase();
      const phone = clean(b.phone, 30).replace(/[^\d+]/g, "");
      const errors = {};
      if (!trip || trip.archived) errors.tripId = "Esta excursión ya no está a la venta";
      if (!Number.isInteger(places) || places < 1 || places > MAX_PLACES) errors.places = `Elige de 1 a ${MAX_PLACES} plazas`;
      if (name.length < 2) errors.name = "Escribe tu nombre";
      if (!EMAIL_RE.test(email)) errors.email = "Escribe un email válido";
      if (phone.replace(/\D/g, "").length < 8) errors.phone = "Escribe tu número de WhatsApp con prefijo de país";
      if (Object.keys(errors).length) return send(res, 400, { error: "invalid", errors });

      const amount = quoteCents(tripId, places);
      const at = now();
      const existingId = clean(b.id, 20).toUpperCase();
      const fields = { trip_id: tripId, places, name, email, phone, amount_cents: amount, updated_at: at };
      if (REQ_ID_RE.test(existingId) && (await store.refreshRequest(existingId, fields))) {
        return send(res, 200, await publicRequest(await store.getRequest(existingId)));
      }
      for (let i = 0; i < 10; i++) {
        const id = `BN-${randomCode(6)}`;
        if (await store.insertRequest({ id, ...fields, created_at: at })) {
          return send(res, 201, await publicRequest(await store.getRequest(id)));
        }
      }
      throw new Error("could not allocate a reference");
    }

    if (path === "/api/requests/lookup" && method === "POST") {
      const b = await readJson(req);
      const email = clean(b.email, 200).toLowerCase();
      const reference = clean(b.reference, 20).toUpperCase();
      const sessionId = clean(b.sessionId, 200);
      if (!EMAIL_RE.test(email)) return send(res, 400, { error: "Escribe el email con el que reservaste" });
      let r = null;
      if (sessionId) r = await store.getRequestBySession(sessionId);
      if (!r && REQ_ID_RE.test(reference)) r = await store.getRequest(reference);
      if (!r) {
        return send(res, 404, {
          error: sessionId && !reference ? "pending" : "not_found",
          message: sessionId && !reference
            ? "Todavía no hemos recibido la confirmación de Stripe. Escribe tu referencia o inténtalo de nuevo en un momento."
            : "Ninguna reserva coincide con esa referencia.",
        });
      }
      if (r.email !== email && r.stripe_email !== email) {
        return send(res, 404, { error: "not_found", message: "Ese email no coincide con esta reserva." });
      }
      return send(res, 200, await publicRequest(r));
    }

    // The post-payment form: turns a Stripe payment into passes for the chosen trip.
    if (path === "/api/passes/claim" && method === "POST") {
      const b = await readJson(req);
      const sessionId = clean(b.sessionId, 200);
      const email = clean(b.email, 200).toLowerCase();
      const name = clean(b.name, 80);
      const phone = clean(b.phone, 30).replace(/[^\d+]/g, "");
      const tripId = clean(b.tripId, 40);
      const trip = getTrip(tripId);
      const errors = {};
      if (!trip) errors.tripId = "Elige tu excursión";
      if (name.length < 2) errors.name = "Escribe tu nombre completo";
      if (!EMAIL_RE.test(email)) errors.email = "Escribe un email válido";
      if (Object.keys(errors).length) return send(res, 400, { error: "invalid", errors });

      // Paid through a link that carried a booking reference: the passes already exist.
      const linked = sessionId ? await store.getRequestBySession(sessionId) : null;
      if (linked) {
        if (linked.email !== email && linked.stripe_email !== email) return send(res, 404, { error: "not_found", message: "Ese email no coincide con este pago." });
        return send(res, 200, await publicRequest(linked));
      }

      // No webhook secret: the owner chose to trust the form. One payment (Stripe session) = one ticket, once.
      if (!(await setting("STRIPE_WEBHOOK_SECRET"))) {
        if (!/^cs_(live|test)_[A-Za-z0-9]+$/.test(sessionId)) {
          return send(res, 400, { error: "no_session", message: "Abre este formulario desde el enlace de Stripe, justo después de pagar." });
        }
        const places = 1;
        const at = now();
        for (let i = 0; i < 10; i++) {
          const r = { id: `BN-${randomCode(6)}`, trip_id: tripId, places, name, email, phone, amount_cents: quoteCents(tripId, places),
            paid_cents: quoteCents(tripId, places), session_id: sessionId || null, stripe_email: null, at };
          if (await store.getRequest(r.id)) continue;
          const passes = newPasses(r, places);
          await store.insertPaidRequest(r, passes);
          const created = await store.getRequest(r.id);
          const emailSent = await emailPasses(req, { request: created, passes, to: email });
          return send(res, 201, { ...(await publicRequest(created)), emailSent });
        }
        throw new Error("could not allocate a reference");
      }

      const payment = sessionId ? await store.getPayment(sessionId) : await store.openPaymentByEmail(email);
      if (!payment) {
        return send(res, 404, { error: "pending", message: "Todavía no hemos recibido la confirmación de tu pago de Stripe." });
      }
      if (payment.email && payment.email !== email) {
        return send(res, 404, { error: "not_found", message: "Usa el mismo email que pusiste en la página de pago de Stripe." });
      }
      if (payment.request_id) {
        const r = await store.getRequest(payment.request_id);
        return send(res, 200, await publicRequest(r));
      }
      const places = 1; // one ticket per payment
      if (payment.amount_cents < quoteCents(tripId, 1)) {
        return send(res, 400, { error: "amount_mismatch", message: `Este pago no cubre una plaza en ${trip.title}. Revisa la excursión elegida.` });
      }
      const at = now();
      for (let i = 0; i < 10; i++) {
        const r = { id: `BN-${randomCode(6)}`, trip_id: tripId, places, name, email, phone, amount_cents: quoteCents(tripId, places),
          paid_cents: payment.amount_cents, stripe_email: payment.email, at };
        if (await store.getRequest(r.id)) continue;
        const passes = newPasses(r, places);
        const claimed = await store.claimPayment(payment.session_id, r, passes);
        const final = claimed ? r.id : (await store.getPayment(payment.session_id)).request_id;
        const out = await publicRequest(await store.getRequest(final));
        if (!claimed) return send(res, 200, out);
        const emailSent = await emailPasses(req, { request: await store.getRequest(r.id), passes, to: email });
        return send(res, 201, { ...out, emailSent });
      }
      throw new Error("could not allocate a reference");
    }

    // Paid places per trip, so the confirmation desk knows which payment link block is next.
    let m = path.match(/^\/api\/trips\/([a-z0-9-]+)\/sold$/);
    if (m && method === "GET") {
      if (!getTrip(m[1])) return send(res, 404, { error: "not_found" });
      const paid = (await store.allRequests()).filter((r) => r.trip_id === m[1] && r.status === "paid");
      return send(res, 200, { tripId: m[1], paidPlaces: paid.reduce((s, r) => s + r.places, 0) });
    }

    // Starts the online payment: a Stripe Checkout page for exactly the amount in the breakdown.
    m = path.match(/^\/api\/requests\/([A-Za-z0-9-]+)\/checkout$/);
    if (m && method === "POST") {
      const id = m[1].toUpperCase();
      const r = REQ_ID_RE.test(id) ? await store.getRequest(id) : null;
      if (!r) return send(res, 404, { error: "not_found" });
      if (r.status === "paid") return send(res, 409, { error: "already_paid" });
      const trip = getTrip(r.trip_id);
      if (!trip || trip.archived) return send(res, 410, { error: "not_on_sale", message: "Esta excursión ya no está a la venta." });
      // A request created before a price change is re-priced before charging.
      const amount = quoteCents(r.trip_id, r.places);
      if (amount !== r.amount_cents) await store.refreshRequest(r.id, { trip_id: r.trip_id, places: r.places, name: r.name, email: r.email, phone: r.phone, amount_cents: amount, updated_at: now() });
      const creds = await redsysCreds();
      if (creds) return send(res, 200, await redsysCheckout(req, { ...r, amount_cents: amount }, creds));
      if (!(await setting("STRIPE_SECRET_KEY"))) return send(res, 503, { error: "payments_not_configured", message: "El pago online todavía no está activado. Escríbenos por WhatsApp." });
      const session = await createCheckout(req, { ...r, amount_cents: amount });
      return send(res, 200, { provider: "stripe", url: session.url });
    }

    // Stripe sends the customer back here after paying. Asking Stripe directly means the passes are
    // issued even when the webhook is not configured or arrives late; the webhook stays idempotent.
    m = path.match(/^\/api\/requests\/([A-Za-z0-9-]+)\/confirm$/);
    if (m && method === "POST") {
      const id = m[1].toUpperCase();
      const r = REQ_ID_RE.test(id) ? await store.getRequest(id) : null;
      if (!r) return send(res, 404, { error: "not_found" });
      const b = r.status === "paid" ? {} : await readJson(req);
      if (r.status !== "paid" && b.Ds_MerchantParameters) {
        // Redsys back on URLOK with its signed parameters: same check as the server notification.
        const out = await applyRedsys({ Ds_MerchantParameters: clean(b.Ds_MerchantParameters, 4000), Ds_Signature: clean(b.Ds_Signature, 200) }, req);
        if (out.status === "declined") return send(res, 402, { error: "declined" });
      } else if (r.status !== "paid" && b.sessionId) {
        const sessionId = clean(b.sessionId, 200);
        if (!/^cs_(live|test)_[A-Za-z0-9]+$/.test(sessionId)) return send(res, 400, { error: "no_session" });
        const session = await stripeApi("GET", `/checkout/sessions/${encodeURIComponent(sessionId)}`);
        if (String(session.client_reference_id || "").toUpperCase() !== r.id) return send(res, 400, { error: "session_mismatch" });
        if (session.payment_status !== "paid") return send(res, 202, { error: "pending" });
        await handleCheckoutCompleted(session, req);
      }
      return send(res, 200, await publicRequest(await store.getRequest(id)));
    }

    m = path.match(/^\/api\/requests\/([A-Za-z0-9-]+)$/);
    if (m && method === "GET") {
      const id = m[1].toUpperCase();
      const r = REQ_ID_RE.test(id) ? await store.getRequest(id) : null;
      if (!r) return send(res, 404, { error: "not_found" });
      return send(res, 200, await publicRequest(r));
    }

    // Redsys' server-to-server notification (form-encoded). The only message that must confirm a payment.
    if (path === "/api/redsys/notification" && method === "POST") {
      const raw = (await readBody(req)).toString("utf8");
      const type = String(req.headers["content-type"] || "");
      let msg;
      try {
        msg = type.includes("json") ? JSON.parse(raw) : Object.fromEntries(new URLSearchParams(raw));
      } catch {
        return send(res, 400, { error: "invalid body" });
      }
      const out = await applyRedsys(msg, req);
      if (out.reason === "bad_signature") return send(res, 400, { error: "bad_signature" });
      return send(res, 200, { received: true, ...out });
    }

    if (path === "/api/stripe/webhook" && method === "POST") {
      const webhookSecret = await setting("STRIPE_WEBHOOK_SECRET");
      if (!webhookSecret) return send(res, 503, { error: "webhook_not_configured" });
      const raw = await readBody(req);
      if (!verifyStripeSignature(raw, req.headers["stripe-signature"], webhookSecret)) {
        return send(res, 400, { error: "bad_signature" });
      }
      let event;
      try {
        event = JSON.parse(raw.toString("utf8"));
      } catch {
        return send(res, 400, { error: "invalid json" });
      }
      let result = { handled: false, reason: "ignored_type" };
      if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
        result = await handleCheckoutCompleted(event.data?.object ?? {}, req);
      }
      if (typeof event.id === "string") await store.claimEvent(event.id, now()); // audit log; handling is idempotent
      return send(res, 200, { received: true, ...result });
    }

    m = path.match(/^\/api\/passes\/([A-Za-z0-9]+)(\/board)?$/);
    if (m) {
      const code = m[1].toUpperCase();
      const pass = PASS_RE.test(code) ? await store.getPass(code) : null;
      if (!m[2] && method === "GET") {
        if (!pass) return send(res, 404, { error: "not_found" });
        const r = await store.getRequest(pass.request_id);
        return send(res, 200, {
          ...publicPass(pass),
          requestId: r.id,
          tripId: r.trip_id,
          tripTitle: getTrip(r.trip_id)?.title ?? r.trip_id,
          places: r.places,
          valid: r.status === "paid",
        });
      }
      if (m[2] && method === "POST") {
        if (!staffPin) return send(res, 503, { error: "staff_pin_not_configured" });
        if (!safeEqual(req.headers["x-staff-pin"] || "", staffPin)) return send(res, 401, { error: "wrong_pin" });
        if (!pass) return send(res, 404, { error: "not_found" });
        const r = await store.getRequest(pass.request_id);
        if (r.status !== "paid") return send(res, 409, { error: "not_paid" });
        const boarded = await store.board(code, now());
        const fresh = await store.getPass(code);
        if (!boarded) return send(res, 409, { error: "already_boarded", boardedAt: fresh.boarded_at });
        return send(res, 200, { ok: true, ...publicPass(fresh) });
      }
    }

    if (path === "/api/staff/login" && method === "POST") {
      if (!staffPin) return send(res, 503, { error: "staff_pin_not_configured" });
      const ip = clientIp(req);
      if ((await store.countFailures(ip, Date.now() - LOGIN_WINDOW_MS)) >= LOGIN_MAX_FAILURES) {
        return send(res, 429, { error: "too_many_attempts" }, { "retry-after": String(LOGIN_WINDOW_MS / 1000) });
      }
      const b = await readJson(req);
      if (!safeEqual(String(b.pin ?? ""), staffPin)) {
        await store.addFailure(ip, Date.now());
        return send(res, 401, { error: "wrong_pin" });
      }
      await store.clearFailures(ip, Date.now() - LOGIN_WINDOW_MS);
      const token = randomBytes(32).toString("base64url");
      await store.addSession(hashToken(token), Date.now() + SESSION_TTL_MS);
      return send(res, 200, { ok: true }, { "set-cookie": cookieHeader(token, SESSION_TTL_MS / 1000) });
    }

    if (path === "/api/staff/session" && method === "GET") {
      return send(res, 200, { authenticated: await hasSession(req), staffPinConfigured: !!staffPin });
    }

    if (path === "/api/staff/logout" && method === "POST") {
      const token = cookies(req).bn_staff;
      if (token) await store.deleteSession(hashToken(token));
      return send(res, 200, { ok: true }, { "set-cookie": cookieHeader("", 0) });
    }

    if (path === "/api/staff/integrations" && (method === "GET" || method === "POST")) {
      if (!(await hasSession(req))) return send(res, 401, { error: "unauthorized" });
      if (method === "POST") {
        const b = await readJson(req);
        const entry = INTEGRATIONS.find((i) => i.name === clean(b.name, 60));
        if (!entry) return send(res, 400, { error: "unknown_integration", message: "Esa clave no la usa la aplicación." });
        if (typeof b.value !== "string") return send(res, 400, { error: "invalid", errors: { value: "Escribe el valor" } });
        const value = b.value.trim().slice(0, 500);
        if (value) await store.setSetting(entry.name, value, now());
        else await store.deleteSetting(entry.name); // empty = fall back to the environment variable
      }
      return send(res, 200, { integrations: await listIntegrations() });
    }

    if (path === "/api/staff/requests" && method === "GET") {
      if (!(await hasSession(req))) return send(res, 401, { error: "unauthorized" });
      const passes = await store.allPasses();
      const byReq = new Map();
      for (const p of passes) {
        if (!byReq.has(p.request_id)) byReq.set(p.request_id, []);
        byReq.get(p.request_id).push(p);
      }
      const requests = await Promise.all((await store.allRequests()).map(async (r) => ({
        ...(await publicRequest(r, byReq.get(r.id) || [])),
        email: r.email,
        phone: r.phone,
        stripeEmail: r.stripe_email,
      })));
      return send(res, 200, { requests });
    }

    return send(res, 404, { error: "not_found" });
  }

  function serveStatic(req, res, url) {
    const root = resolve(staticDir);
    let file = normalize(join(root, decodeURIComponent(url.pathname)));
    if (!file.startsWith(root)) file = join(root, "index.html");
    if (!existsSync(file) || statSync(file).isDirectory()) file = join(root, "index.html");
    const ext = extname(file);
    res.writeHead(200, {
      "content-type": MIME[ext] || "application/octet-stream",
      "cache-control": file.includes(`${root}/assets/`) ? "public, max-age=31536000, immutable" : "no-cache",
      "x-content-type-options": "nosniff",
    });
    createReadStream(file).pipe(res);
  }

  return async function handler(req, res) {
    const url = new URL(req.url, "http://localhost");
    try {
      if (url.pathname.startsWith("/api/")) return await api(req, res, url);
      if (staticDir && (req.method === "GET" || req.method === "HEAD")) return serveStatic(req, res, url);
      send(res, 404, { error: "not_found" });
    } catch (e) {
      if (e.status) return send(res, e.status, { error: e.message });
      console.error(e);
      send(res, 500, { error: "server_error" });
    }
  };
}
