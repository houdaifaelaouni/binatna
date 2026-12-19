/** The public address (the apex redirects here). Production uses it when NEXT_PUBLIC_SITE_URL is missing, localhost or a vercel.app URL. */
const PRODUCTION_ORIGIN = "https://www.binatnaa.com";

/**
 * Where the app really answers: payment returns, webhooks and links inside
 * emails. Unlike siteUrl() it never rewrites to binatnaa.com, so a payment is
 * never sent back to the old WordPress site.
 */
export function appUrl(): string {
  const candidates = [
    process.env.NEXT_PUBLIC_SITE_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : undefined,
    process.env.VERCEL_BRANCH_URL ? `https://${process.env.VERCEL_BRANCH_URL}` : undefined,
  ];
  const hit = candidates.find((u) => u && !/^https?:\/\/localhost/.test(u));
  return (hit ?? "http://localhost:3000").replace(/\/$/, "");
}

/** Canonical origin, without trailing slash. */
export function siteUrl(): string {
  const url = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
  // Emails, tickets, QR codes, canonicals and the sitemap all use this address, so
  // production must never answer with localhost or a *.vercel.app deployment.
  if (
    process.env.VERCEL_ENV === "production" &&
    /(^localhost|^127\.0\.0\.1|\.vercel\.app)$/.test(new URL(url).hostname)
  )
    return PRODUCTION_ORIGIN;
  return url;
}

/** Indexing stays off on previews until launch (Sprint 9 sets this on production). */
export function indexingAllowed(): boolean {
  return process.env.NEXT_PUBLIC_ALLOW_INDEXING === "true";
}
