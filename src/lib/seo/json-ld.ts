import { localizePath, type Locale } from "@/lib/i18n/config";
import type { SiteSettings } from "@/lib/settings";
import { site } from "@/lib/site";
import type { TourDetail } from "@/lib/tours/types";
import { siteUrl } from "./site-url";

type Json = Record<string, unknown>;

const ORG_ID = () => `${siteUrl()}/#organization`;

/** Google wants absolute image URLs in structured data; local photos are stored as "/photos/...". */
export function absoluteUrl(url: string): string {
  return /^https?:\/\//i.test(url) ? url : `${siteUrl()}${url.startsWith("/") ? "" : "/"}${url}`;
}

/** Brand entity for Google's knowledge panel and AI answers; contact data comes from Ajustes. */
export function organizationJsonLd(s: SiteSettings): Json {
  const sameAs = Object.values(s.socials);
  return {
    "@context": "https://schema.org",
    "@type": "TravelAgency",
    "@id": ORG_ID(),
    name: site.name,
    url: siteUrl(),
    logo: `${siteUrl()}/brand/binatna-logo.png`,
    image: `${siteUrl()}/video/hero-poster-v3.jpg`,
    description: site.tagline,
    telephone: s.phoneDisplay.replace(/\s/g, ""),
    ...(s.email ? { email: s.email } : {}),
    // City level only: the site never shows a street address (owner rule).
    address: {
      "@type": "PostalAddress",
      addressLocality: "Barcelona",
      addressRegion: "Cataluña",
      addressCountry: "ES",
    },
    // Coaches leave from Barcelona and Mataró; customers live all over Spain.
    areaServed: [
      { "@type": "City", name: "Barcelona" },
      { "@type": "City", name: "Mataró" },
      { "@type": "Country", name: "España" },
    ],
    // Contact is by WhatsApp message only (no calls).
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer service",
      url: s.whatsappHref,
      availableLanguage: ["es", "ar", "fr", "en"],
    },
    ...(sameAs.length ? { sameAs } : {}),
  };
}

export function websiteJsonLd(locale: Locale): Json {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: site.name,
    url: `${siteUrl()}${localizePath("/", locale) === "/" ? "" : localizePath("/", locale)}`,
    inLanguage: locale,
    publisher: { "@id": ORG_ID() },
  };
}

/**
 * TouristTrip with one Offer per upcoming departure (FR-28). Also typed Product, the type
 * Google shows price snippets for. No ratings: none are real yet.
 */
export function tourJsonLd(tour: TourDetail, locale: Locale): Json {
  const url = `${siteUrl()}${localizePath(`/excursiones/${tour.slug}`, locale)}`;
  return {
    "@context": "https://schema.org",
    "@type": ["TouristTrip", "Product"],
    name: tour.title,
    url,
    description: tour.seoDescription ?? tour.summary ?? undefined,
    image: tour.images.slice(0, 5).map((i) => absoluteUrl(i.url)),
    touristType: "Grupos",
    itinerary: tour.itinerary.length
      ? {
          "@type": "ItemList",
          itemListElement: tour.itinerary.map((s, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: s.title,
          })),
        }
      : undefined,
    inLanguage: locale,
    brand: { "@type": "Brand", name: site.name },
    provider: { "@id": ORG_ID() },
    offers: tour.departures.map((d) => ({
      "@type": "Offer",
      url,
      price: (d.priceCents / 100).toFixed(2),
      priceCurrency: "EUR",
      seller: { "@id": ORG_ID() },
      availability:
        d.status === "open" && d.seatsLeft > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/SoldOut",
      availabilityStarts: d.startsAt,
      inventoryLevel: { "@type": "QuantitativeValue", value: d.seatsLeft },
    })),
  };
}

export function faqJsonLd(faqs: { question: string; answer: string }[]): Json | null {
  if (!faqs.length) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: { "@type": "Answer", text: f.answer },
    })),
  };
}

export function blogPostingJsonLd(
  post: {
    slug: string;
    title: string;
    excerpt: string | null;
    seoDescription: string | null;
    publishedAt: string | null;
    updatedAt: string;
    cover: { url: string } | null;
  },
  locale: Locale,
): Json {
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.seoDescription ?? post.excerpt ?? undefined,
    datePublished: post.publishedAt ?? undefined,
    dateModified: post.updatedAt,
    image: post.cover ? [absoluteUrl(post.cover.url)] : undefined,
    mainEntityOfPage: `${siteUrl()}${localizePath(`/blog/${post.slug}`, locale)}`,
    inLanguage: locale,
    author: { "@id": ORG_ID() },
    publisher: { "@id": ORG_ID() },
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]): Json {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: `${siteUrl()}${it.path}`,
    })),
  };
}

/** Serialises for a <script type="application/ld+json">, escaping "<" so content can't close the tag. */
export function jsonLdScript(data: Json | Json[]): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
