import type { MetadataRoute } from "next";
import { locales } from "@/lib/i18n/config";
import { siteUrl } from "@/lib/seo/site-url";
import { indexingEnabled } from "@/lib/settings";

// Checkout, cart and paid-ads landings, in every language prefix.
const PRIVATE = ["/reservar", "/carrito", "/l/"];

export default async function robots(): Promise<MetadataRoute.Robots> {
  if (!(await indexingEnabled())) {
    // Previews and pre-launch production: keep everything out of search.
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/admin",
        "/api",
        "/conductor",
        ...PRIVATE,
        ...locales.flatMap((l) => PRIVATE.map((p) => `/${l}${p}`)),
      ],
    },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
