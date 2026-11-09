import { createServer } from "node:http";
import { existsSync } from "node:fs";
import { openDb } from "./db.mjs";
import { createApp } from "./app.mjs";

const port = Number(process.env.PORT) || 8788;
const db = openDb();
const staticDir = process.env.NODE_ENV === "production" && existsSync("dist") ? "dist" : null;
const server = createServer(createApp({ db, staticDir }));

server.listen(port, () => {
  console.log(`Tripcelona API on http://localhost:${port}${staticDir ? " (serving dist/)" : ""}`);
  if (!process.env.STRIPE_WEBHOOK_SECRET) console.warn("  STRIPE_WEBHOOK_SECRET is empty: the webhook answers 503.");
  if (!process.env.STAFF_PIN) console.warn("  STAFF_PIN is empty: boarding and /dashboard are disabled.");
});
