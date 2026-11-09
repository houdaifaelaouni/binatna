// Vercel Function: every /api/* request is rewritten here (see vercel.json).
import { createApp } from "../server/app.mjs";
import { storeFromEnv } from "../server/store-postgres.mjs";

const store = storeFromEnv();
const app = store ? createApp({ store }) : null;

export const config = { api: { bodyParser: false } };

export default async function handler(req, res) {
  // The rewrite passes the original path as ?__path=…; rebuild req.url from it.
  const url = new URL(req.url, "http://x");
  const original = url.searchParams.get("__path");
  if (original !== null) {
    url.searchParams.delete("__path");
    const qs = url.searchParams.toString();
    req.url = `/api/${original}${qs ? `?${qs}` : ""}`;
  }
  if (!app && req.url.split("?")[0] === "/api/health") {
    res.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" });
    return res.end(JSON.stringify({ ok: false, databaseConfigured: false, webhookConfigured: !!process.env.STRIPE_WEBHOOK_SECRET, staffPinConfigured: !!process.env.STAFF_PIN }));
  }
  if (!app) {
    res.writeHead(503, { "content-type": "application/json" });
    return res.end(JSON.stringify({ error: "database_not_configured", message: "Set DATABASE_URL in the Vercel project settings." }));
  }
  return app(req, res);
}
