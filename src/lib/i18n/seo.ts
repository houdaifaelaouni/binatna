import type { Metadata } from "next";
import { defaultLocale, htmlLang, localizePath, locales, ogLocales, type Locale } from "./config";

const BRAND = "Binatna";
/** Site-wide share image (1920×1080) for pages without a photo of their own. */
export const DEFAULT_OG_IMAGE = "/video/hero-poster-v3.jpg";

/** Canonical URL for this language plus hreflang links to every translation. */
export function alternatesFor(path: string, locale: Locale) {
  return {
    canonical: localizePath(path, locale),
    languages: {
      ...Object.fromEntries(locales.map((l) => [htmlLang[l], localizePath(path, l)])),
      "x-default": localizePath(path, defaultLocale),
    },
  };
}

/** Search snippets are cut around 160 characters; cut on a word instead of mid-word. */
export function clip(text: string | null | undefined, max = 160): string | undefined {
  const s = text?.replace(/\s+/g, " ").trim();
  if (!s) return undefined;
  if (s.length <= max) return s;
  return `${s.slice(0, max - 1).replace(/\s+\S*$/, "")}…`;
}

/**
 * Title, description, canonical, hreflang, Open Graph and Twitter card for one public page.
 * Next replaces (not merges) a layout's openGraph when a page sets one, so every page
 * gets the full set here.
 */
export function pageMeta(
  locale: Locale,
  path: string,
  opts: {
    title: string;
    description?: string | null;
    image?: { url: string; alt?: string | null } | null;
    type?: "website" | "article";
    publishedTime?: string | null;
  },
): Metadata {
  // Admin SEO titles often end in "| Binatna" already; don't let the template add it twice.
  const title = opts.title.includes(BRAND) ? { absolute: opts.title } : opts.title;
  const shareTitle = opts.title.includes(BRAND) ? opts.title : `${opts.title} | ${BRAND}`;
  const description = clip(opts.description);
  const images = [
    opts.image
      ? { url: opts.image.url, alt: opts.image.alt ?? opts.title }
      : { url: DEFAULT_OG_IMAGE, width: 1920, height: 1080, alt: BRAND },
  ];
  return {
    title,
    description,
    alternates: alternatesFor(path, locale),
    openGraph: {
      type: opts.type ?? "website",
      siteName: BRAND,
      locale: ogLocales[locale],
      alternateLocale: locales.filter((l) => l !== locale).map((l) => ogLocales[l]),
      url: localizePath(path, locale),
      title: shareTitle,
      description,
      images,
      ...(opts.publishedTime ? { publishedTime: opts.publishedTime } : {}),
    },
    twitter: { card: "summary_large_image", title: shareTitle, description, images },
  };
}
