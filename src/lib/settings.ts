import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { indexingAllowed } from "@/lib/seo/site-url";
import { site } from "@/lib/site";
import { createPublicClient } from "@/lib/supabase/public";

/** Cache tag for public settings; the settings form calls updateTag(SETTINGS_TAG). */
export const SETTINGS_TAG = "settings";

export const SOCIAL_NETWORKS = [
  "instagram",
  "facebook",
  "tiktok",
  "youtube",
  "linkedin",
  "tripadvisor",
  "google",
] as const;
export type SocialNetwork = (typeof SOCIAL_NETWORKS)[number];
export const SOCIAL_LABELS: Record<SocialNetwork, string> = {
  instagram: "Instagram",
  facebook: "Facebook",
  tiktok: "TikTok",
  youtube: "YouTube",
  linkedin: "LinkedIn",
  tripadvisor: "Tripadvisor",
  google: "Google Maps",
};

export type SiteSettings = {
  phoneDisplay: string;
  phoneHref: string;
  whatsappDisplay: string;
  whatsappHref: string;
  email: string | null;
  socials: Partial<Record<SocialNetwork, string>>;
  banner: { active: boolean; text: string; href: string };
  quoteExtras: string[];
  quoteNote: string | null;
  meetingPoint: string;
  /** Owner identity for the legal pages (LSSI-CE art. 10). */
  legal: { titular: string | null; nif: string | null; domicilio: string | null };
  /** Owner's "show the site on Google" switch; see indexingEnabled(). */
  allowIndexing: boolean;
  /** Search Console / Bing Webmaster ownership codes (meta-tag method). */
  verification: { google: string | null; bing: string | null };
  /** "Leave a review" link from Google Business Profile; the review email and QR point here. */
  reviewUrl: string | null;
  /** Real community numbers typed by the owner (owner plan, stage 4). Null hides a figure. */
  stats: CommunityStats;
  /** Home hero photo chosen in Admin > Ajustes (https URL), or null for the built-in one. */
  heroImage: string | null;
};

export type CommunityStats = {
  travellers: number | null;
  trips: number | null;
  destinations: number | null;
  followers: number | null;
};

const count = (x: unknown): number | null =>
  typeof x === "number" && Number.isInteger(x) && x > 0 ? x : null;

/** Accepts the bare code or the whole `<meta … content="…">` tag Google/Bing hand out. */
export function verificationCode(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const code = (raw.match(/content=["']([^"']+)["']/)?.[1] ?? raw).trim();
  return /^[\w-]{10,100}$/.test(code) ? code : null;
}

const digits = (s: string) => s.replace(/[^\d+]/g, "");

export function settingsFromRows(rows: { key: string; value: unknown }[]): SiteSettings {
  const v = new Map(rows.map((r) => [r.key, r.value]));
  const str = (key: string) => {
    const x = v.get(key);
    return typeof x === "string" && x.trim() ? x.trim() : null;
  };
  const phone = str("phone") ?? site.phoneDisplay;
  const whatsapp = str("whatsapp") ?? phone;
  const socialsRaw = v.get("socials");
  // Binatna's own accounts (owner plan, 2026-12-09) until Admin > Ajustes saves its own list.
  const socials: SiteSettings["socials"] =
    !socialsRaw || (typeof socialsRaw === "object" && Object.keys(socialsRaw).length === 0)
      ? {
          instagram: "https://www.instagram.com/binatna_bcn",
          tiktok: "https://www.tiktok.com/@binatna_bcn",
        }
      : {};
  if (socialsRaw && typeof socialsRaw === "object") {
    for (const net of SOCIAL_NETWORKS) {
      const url = (socialsRaw as Record<string, unknown>)[net];
      if (typeof url === "string" && /^https:\/\//.test(url)) socials[net] = url;
    }
  }
  const bannerRaw = (v.get("banner") ?? {}) as Record<string, unknown>;
  const extras = v.get("quote_extras");
  const legalRaw = (v.get("legal_identity") ?? {}) as Record<string, unknown>;
  const statsRaw = (v.get("community_stats") ?? {}) as Record<string, unknown>;
  const legalStr = (k: string) =>
    typeof legalRaw[k] === "string" && (legalRaw[k] as string).trim()
      ? (legalRaw[k] as string).trim()
      : null;
  return {
    phoneDisplay: phone,
    // WhatsApp only, no calls (owner rule 2026-12-05): never a tel: link.
    phoneHref: `https://wa.me/${digits(whatsapp).replace(/^\+/, "")}`,
    whatsappDisplay: whatsapp,
    whatsappHref: `https://wa.me/${digits(whatsapp).replace(/^\+/, "")}`,
    email: str("email"),
    socials,
    banner: {
      active:
        bannerRaw.active === true && typeof bannerRaw.text === "string" && !!bannerRaw.text.trim(),
      text: typeof bannerRaw.text === "string" ? bannerRaw.text : "",
      href: typeof bannerRaw.href === "string" ? bannerRaw.href : "",
    },
    quoteExtras: Array.isArray(extras)
      ? extras.filter((e): e is string => typeof e === "string")
      : [],
    quoteNote: str("quote_note"),
    meetingPoint: str("meeting_point") ?? site.meetingPoint,
    legal: { titular: legalStr("titular"), nif: legalStr("nif"), domicilio: legalStr("domicilio") },
    allowIndexing: v.get("allow_indexing") === true,
    verification: {
      google: verificationCode((v.get("search_verification") as Record<string, unknown>)?.google),
      bing: verificationCode((v.get("search_verification") as Record<string, unknown>)?.bing),
    },
    reviewUrl: /^https:\/\/\S+$/.test(str("review_url") ?? "") ? str("review_url") : null,
    stats: {
      travellers: count(statsRaw.travellers),
      trips: count(statsRaw.trips),
      destinations: count(statsRaw.destinations),
      followers: count(statsRaw.followers),
    },
    heroImage: /^https:\/\/\S+$/.test(str("hero_image") ?? "") ? str("hero_image") : null,
  };
}

/** Public settings (phone, WhatsApp, email, socials, banner). Cached; refreshed on save. */
export async function getSiteSettings(): Promise<SiteSettings> {
  "use cache";
  cacheTag(SETTINGS_TAG);
  cacheLife("hours");
  const { data, error } = await createPublicClient().from("settings").select("key, value");
  if (error) {
    console.error("[settings] falling back to defaults:", error.message);
    return settingsFromRows([]);
  }
  return settingsFromRows(data ?? []);
}

/**
 * Whether search engines may index the site: the NEXT_PUBLIC_ALLOW_INDEXING env flag, or the
 * owner's switch in Ajustes. The switch only counts on the production deploy, so previews
 * never get indexed.
 */
export async function indexingEnabled(): Promise<boolean> {
  if (indexingAllowed()) return true;
  if (process.env.VERCEL_ENV !== "production") return false;
  return (await getSiteSettings()).allowIndexing;
}

export function whatsappLink(settings: SiteSettings, message?: string): string {
  return message
    ? `${settings.whatsappHref}?text=${encodeURIComponent(message)}`
    : settings.whatsappHref;
}

/**
 * Values for `[tripola dato="x"]` tokens in the legal pages. Binatna is an
 * online agency and the site shows no street address anywhere, Aviso legal
 * included (owner rule, 2026-12-05): the domicilio token only says the city.
 * The number is WhatsApp only.
 */
export function legalTokens(s: SiteSettings): Record<string, string> {
  const t: Record<string, string> = {
    web: "binatnaa.com",
    telefono: s.whatsappDisplay,
  };
  // Until the owner sets an email in Admin → Ajustes, point to WhatsApp, not "(pendiente)".
  t.email = s.email ?? `WhatsApp ${s.whatsappDisplay}`;
  // Same company identity as the footer (Binatna is a brand of Tripcelona S.L.).
  t.titular = s.legal.titular ?? "Tripcelona S.L.";
  t.nif = s.legal.nif ?? "B05917125";
  t.domicilio = "Barcelona"; // pages write "[domicilio], España"
  return t;
}
