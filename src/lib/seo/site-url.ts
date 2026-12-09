/** The public address. Production falls back to it when NEXT_PUBLIC_SITE_URL is a vercel.app URL. */
const PRODUCTION_ORIGIN = "https://binatnaa.com";

/** Canonical origin, without trailing slash. */
export function siteUrl(): string {
  const url = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
  // *.vercel.app sits behind Vercel's login, so Google can't crawl it: never canonicalise there.
  if (process.env.VERCEL_ENV === "production" && /\.vercel\.app$/.test(new URL(url).host))
    return PRODUCTION_ORIGIN;
  return url;
}

/** Indexing stays off on previews until launch (Sprint 9 sets this on production). */
export function indexingAllowed(): boolean {
  return process.env.NEXT_PUBLIC_ALLOW_INDEXING === "true";
}
