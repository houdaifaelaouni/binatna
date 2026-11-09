import { createServer } from "node:http";
import { existsSync } from "node:fs";
import { createApp } from "./app.mjs";
import { storeFromEnv } from "./store-postgres.mjs";

const port = Number(process.env.PORT) || 8788;
// DATABASE_URL (Supabase) wins; otherwise a local SQLite file.
const store = storeFromEnv() ?? (await import("./store-sqlite.mjs")).sqliteStore();
const staticDir = process.env.NODE_ENV === "production" && existsSync("dist") ? "dist" : null;
const server = createServer(createApp({ store, staticDir }));

server.listen(port, () => {
  console.log(`Tripcelona API on http://localhost:${port} using ${process.env.DATABASE_URL ? "Postgres" : "SQLite"}${staticDir ? ", serving dist/" : ""}`);
  if (!process.env.STRIPE_WEBHOOK_SECRET) console.warn("  STRIPE_WEBHOOK_SECRET is empty: the webhook answers 503.");
  if (!process.env.STAFF_PIN) console.warn("  STAFF_PIN is empty: boarding and /dashboard are disabled.");
});
