import { createReadStream, existsSync, statSync } from "node:fs";
import { extname, join, normalize, resolve } from "node:path";
import { randomBytes, timingSafeEqual, createHash } from "node:crypto";
import { getTrip, quoteCents, MAX_PLACES } from "./trips.mjs";
import { verifyStripeSignature } from "./stripe.mjs";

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
const REQ_ID_RE = /^TC-[A-Z0-9]{6}$/;
const PASS_RE = /^[A-Z0-9]{10}$/;

function clean(s, max) {
  return typeof s === "string" ? s.trim().slice(0, max) : "";
}

export function createApp({ db, env = process.env, staticDir = null }) {
  const staffPin = env.STAFF_PIN || "";
  const webhookSecret = env.STRIPE_WEBHOOK_SECRET || "";
  const secureCookie = env.NODE_ENV === "production";
  const sessions = new Map(); // token -> expiresAt
  const failures = new Map(); // ip -> [timestamps]

  const q = {
    getRequest: db.prepare("SELECT * FROM requests WHERE id = ?"),
    getRequestBySession: db.prepare("SELECT * FROM requests WHERE stripe_session_id = ?"),
    insertRequest: db.prepare(`INSERT INTO requests
      (id, trip_id, places, name, email, phone, amount_cents, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'awaiting_payment', ?, ?)`),
    refreshRequest: db.prepare(`UPDATE requests SET trip_id = ?, places = ?, name = ?, email = ?, phone = ?,
      amount_cents = ?, updated_at = ? WHERE id = ?`),
    markPaid: db.prepare(`UPDATE requests SET status = ?, paid_cents = ?, stripe_session_id = ?, stripe_email = ?,
      places = ?, paid_at = ?, updated_at = ? WHERE id = ?`),
    passesFor: db.prepare("SELECT * FROM passes WHERE request_id = ? ORDER BY seat"),
    insertPass: db.prepare("INSERT INTO passes (code, request_id, seat, passenger, issued_at) VALUES (?, ?, ?, ?, ?)"),
    getPass: db.prepare("SELECT * FROM passes WHERE code = ?"),
    board: db.prepare("UPDATE passes SET boarded_at = ? WHERE code = ? AND boarded_at IS NULL"),
    seenEvent: db.prepare("SELECT 1 FROM stripe_events WHERE id = ?"),
    recordEvent: db.prepare("INSERT OR IGNORE INTO stripe_events (id, received_at) VALUES (?, ?)"),
    allRequests: db.prepare("SELECT * FROM requests ORDER BY trip_id, created_at DESC"),
    allPasses: db.prepare("SELECT * FROM passes ORDER BY request_id, seat"),
  };

  function publicPass(p) {
    return { code: p.code, seat: p.seat, passenger: p.passenger, issuedAt: p.issued_at, boardedAt: p.boarded_at };
  }

  function publicRequest(r, passes = q.passesFor.all(r.id)) {
    return {
      id: r.id,
      tripId: r.trip_id,
      tripTitle: getTrip(r.trip_id)?.title ?? r.trip_id,
      places: r.places,
      name: r.name,
      amountCents: r.amount_cents,
      paidCents: r.paid_cents,
      status: r.status,
      createdAt: r.created_at,
      paidAt: r.paid_at,
      passes: passes.map(publicPass),
    };
  }

  function issuePasses(req, places, at) {
    for (let seat = 1; seat <= places; seat++) {
      const passenger = seat === 1 ? req.name : `${req.name} +${seat - 1}`;
      // retry on the (very unlikely) code collision
      for (let attempt = 0; attempt < 5; attempt++) {
        try {
          q.insertPass.run(randomCode(10), req.id, seat, passenger, at);
          break;
        } catch (e) {
          if (String(e.message).includes("UNIQUE constraint failed: passes.request_id")) return;
          if (attempt === 4) throw e;
        }
      }
    }
  }

  // ---- Stripe webhook --------------------------------------------------
  function handleCheckoutCompleted(session) {
    const ref = typeof session.client_reference_id === "string" ? session.client_reference_id.trim().toUpperCase() : "";
    const req = ref ? q.getRequest.get(ref) : null;
    if (!req) return { handled: false, reason: "unknown_reference" };
    if (session.payment_status && session.payment_status !== "paid") return { handled: false, reason: "not_paid" };
    if (req.status === "paid") return { handled: true, reason: "already_paid" };

    const trip = getTrip(req.trip_id);
    const expected = quoteCents(req.trip_id, req.places);
    const paid = Number(session.amount_total) || 0;
    const at = now();
    const email = clean(session.customer_details?.email ?? session.customer_email ?? "", 200).toLowerCase() || null;

    db.exec("BEGIN IMMEDIATE");
    try {
      if (paid < expected) {
        q.markPaid.run("underpaid", paid, session.id ?? null, email, req.places, at, at, req.id);
      } else {
        // A customer who raised the quantity on Stripe paid for extra places: honour them, capped.
        const paidPlaces = Math.min(MAX_PLACES, Math.max(req.places, Math.floor(paid / trip.priceCents)));
        q.markPaid.run("paid", paid, session.id ?? null, email, paidPlaces, at, at, req.id);
        issuePasses(req, paidPlaces, at);
      }
      db.exec("COMMIT");
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
    return { handled: true, status: paid < expected ? "underpaid" : "paid" };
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

  function hasSession(req) {
    const token = cookies(req).tc_staff;
    if (!token) return false;
    const exp = sessions.get(token);
    if (!exp) return false;
    if (exp < Date.now()) {
      sessions.delete(token);
      return false;
    }
    return true;
  }

  function clientIp(req) {
    return req.socket.remoteAddress || "unknown";
  }

  function recentFailures(ip) {
    const cutoff = Date.now() - LOGIN_WINDOW_MS;
    const list = (failures.get(ip) || []).filter((t) => t > cutoff);
    if (list.length) failures.set(ip, list);
    else failures.delete(ip);
    return list;
  }

  function cookieHeader(value, maxAge) {
    return `tc_staff=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secureCookie ? "; Secure" : ""}`;
  }

  // ---- routes ----------------------------------------------------------
  async function api(req, res, url) {
    const path = url.pathname;
    const method = req.method;

    if (path === "/api/health" && method === "GET") {
      return send(res, 200, { ok: true, webhookConfigured: !!webhookSecret, staffPinConfigured: !!staffPin });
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
      if (!trip) errors.tripId = "Unknown trip";
      if (!Number.isInteger(places) || places < 1 || places > MAX_PLACES) errors.places = `Choose 1 to ${MAX_PLACES} places`;
      if (name.length < 2) errors.name = "Enter your name";
      if (!EMAIL_RE.test(email)) errors.email = "Enter a valid email";
      if (phone.replace(/\D/g, "").length < 8) errors.phone = "Enter your WhatsApp number with country code";
      if (Object.keys(errors).length) return send(res, 400, { error: "invalid", errors });

      const amount = quoteCents(tripId, places);
      const at = now();
      const existingId = clean(b.id, 20).toUpperCase();
      const existing = REQ_ID_RE.test(existingId) ? q.getRequest.get(existingId) : null;
      if (existing && existing.status === "awaiting_payment") {
        q.refreshRequest.run(tripId, places, name, email, phone, amount, at, existing.id);
        return send(res, 200, publicRequest(q.getRequest.get(existing.id)));
      }
      let id;
      for (let i = 0; i < 10; i++) {
        id = `TC-${randomCode(6)}`;
        if (!q.getRequest.get(id)) break;
      }
      q.insertRequest.run(id, tripId, places, name, email, phone, amount, at, at);
      return send(res, 201, publicRequest(q.getRequest.get(id)));
    }

    if (path === "/api/requests/lookup" && method === "POST") {
      const b = await readJson(req);
      const email = clean(b.email, 200).toLowerCase();
      const reference = clean(b.reference, 20).toUpperCase();
      const sessionId = clean(b.sessionId, 200);
      if (!EMAIL_RE.test(email)) return send(res, 400, { error: "Enter the email you booked with" });
      let r = null;
      if (sessionId) r = q.getRequestBySession.get(sessionId);
      if (!r && REQ_ID_RE.test(reference)) r = q.getRequest.get(reference);
      if (!r) {
        return send(res, 404, {
          error: sessionId && !reference ? "pending" : "not_found",
          message: sessionId && !reference
            ? "We have not received Stripe's confirmation yet. Enter your booking reference, or try again in a moment."
            : "No booking matches that reference.",
        });
      }
      if (r.email !== email && r.stripe_email !== email) {
        return send(res, 404, { error: "not_found", message: "That email does not match this booking." });
      }
      return send(res, 200, publicRequest(r));
    }

    let m = path.match(/^\/api\/requests\/([A-Za-z0-9-]+)$/);
    if (m && method === "GET") {
      const r = q.getRequest.get(m[1].toUpperCase());
      if (!r) return send(res, 404, { error: "not_found" });
      return send(res, 200, publicRequest(r));
    }

    if (path === "/api/stripe/webhook" && method === "POST") {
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
      if (event.id && q.seenEvent.get(event.id)) return send(res, 200, { received: true, duplicate: true });
      let result = { handled: false, reason: "ignored_type" };
      if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
        result = handleCheckoutCompleted(event.data?.object ?? {});
      }
      if (event.id) q.recordEvent.run(event.id, now());
      return send(res, 200, { received: true, ...result });
    }

    m = path.match(/^\/api\/passes\/([A-Za-z0-9]+)(\/board)?$/);
    if (m) {
      const code = m[1].toUpperCase();
      const pass = PASS_RE.test(code) ? q.getPass.get(code) : null;
      if (!m[2] && method === "GET") {
        if (!pass) return send(res, 404, { error: "not_found" });
        const r = q.getRequest.get(pass.request_id);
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
        const r = q.getRequest.get(pass.request_id);
        if (r.status !== "paid") return send(res, 409, { error: "not_paid" });
        const info = q.board.run(now(), code);
        const fresh = q.getPass.get(code);
        if (info.changes === 0) return send(res, 409, { error: "already_boarded", boardedAt: fresh.boarded_at });
        return send(res, 200, { ok: true, ...publicPass(fresh) });
      }
    }

    if (path === "/api/staff/login" && method === "POST") {
      if (!staffPin) return send(res, 503, { error: "staff_pin_not_configured" });
      const ip = clientIp(req);
      if (recentFailures(ip).length >= LOGIN_MAX_FAILURES) {
        return send(res, 429, { error: "too_many_attempts" }, { "retry-after": String(LOGIN_WINDOW_MS / 1000) });
      }
      const b = await readJson(req);
      if (!safeEqual(String(b.pin ?? ""), staffPin)) {
        failures.set(ip, [...recentFailures(ip), Date.now()]);
        return send(res, 401, { error: "wrong_pin" });
      }
      failures.delete(ip);
      const token = randomBytes(32).toString("base64url");
      sessions.set(token, Date.now() + SESSION_TTL_MS);
      return send(res, 200, { ok: true }, { "set-cookie": cookieHeader(token, SESSION_TTL_MS / 1000) });
    }

    if (path === "/api/staff/session" && method === "GET") {
      return send(res, 200, { authenticated: hasSession(req), staffPinConfigured: !!staffPin });
    }

    if (path === "/api/staff/logout" && method === "POST") {
      const token = cookies(req).tc_staff;
      if (token) sessions.delete(token);
      return send(res, 200, { ok: true }, { "set-cookie": cookieHeader("", 0) });
    }

    if (path === "/api/staff/requests" && method === "GET") {
      if (!hasSession(req)) return send(res, 401, { error: "unauthorized" });
      const passes = q.allPasses.all();
      const byReq = new Map();
      for (const p of passes) {
        if (!byReq.has(p.request_id)) byReq.set(p.request_id, []);
        byReq.get(p.request_id).push(p);
      }
      const requests = q.allRequests.all().map((r) => ({
        ...publicRequest(r, byReq.get(r.id) || []),
        email: r.email,
        phone: r.phone,
        stripeEmail: r.stripe_email,
      }));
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
