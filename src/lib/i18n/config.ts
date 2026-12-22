/** Languages of the public site. Spanish is the default and has no URL prefix. */
/**
 * "ar" is Moroccan Darija (Morocco flag, the /ar site); "arb" is Modern
 * Standard Arabic (Saudi flag, /arb). Owner, 2026-12-22.
 */
export const locales = ["es", "ar", "arb", "en", "fr"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "es";

export const isLocale = (value: string | undefined | null): value is Locale =>
  !!value && (locales as readonly string[]).includes(value);

export const localeNames: Record<Locale, string> = {
  es: "Español",
  ar: "الدارجة",
  arb: "العربية",
  fr: "Français",
  en: "English",
};

/** Flag shown next to each language in the switcher (owner plan 2026-12-09). */
export const localeFlags: Record<Locale, string> = {
  es: "🇪🇸",
  ar: "🇲🇦",
  arb: "🇸🇦",
  fr: "🇫🇷",
  en: "🇬🇧",
};

/** Right-to-left languages. */
export const isRtl = (locale: Locale) => locale === "ar" || locale === "arb";
export const dirOf = (locale: Locale): "rtl" | "ltr" => (isRtl(locale) ? "rtl" : "ltr");

/** BCP 47 / OpenGraph locale codes. */
export const ogLocales: Record<Locale, string> = {
  es: "es_ES",
  ar: "ar_MA",
  arb: "ar_AR",
  fr: "fr_FR",
  en: "en_GB",
};

/** hreflang / <html lang>: Darija is Arabic as written in Morocco. */
export const htmlLang: Record<Locale, string> = {
  es: "es",
  ar: "ar-MA",
  arb: "ar",
  fr: "fr",
  en: "en",
};

/**
 * Trip and page texts stored per language. Standard Arabic has its own rows
 * ("arb") and falls back to the Darija rows ("ar") for anything missing.
 */
export const contentLocales = (locale: Locale): Locale[] =>
  locale === "arb" ? ["arb", "ar"] : [locale];

const isExternal = (href: string) =>
  /^([a-z][a-z0-9+.-]*:|\/\/|#)/i.test(href) || href === "" || !href.startsWith("/");

/** "/excursiones/x" -> "/en/excursiones/x" (Spanish stays unprefixed). External links pass through. */
export function localizePath(href: string, locale: Locale): string {
  if (isExternal(href) || locale === defaultLocale) return href;
  // Never prefix areas that are not part of the translated site.
  if (/^\/(admin|api|health|wp-content|brand)(\/|$|\?|#)/.test(href)) return href;
  if (href === "/") return `/${locale}`;
  if (/^\/[?#]/.test(href)) return `/${locale}${href.slice(1)}`;
  return `/${locale}${href}`;
}

/** "/en/excursiones/x" -> { locale: "en", path: "/excursiones/x" }; no prefix means Spanish. */
export function splitLocale(pathname: string): { locale: Locale; path: string } {
  const m = pathname.match(/^\/([a-z]{2,3})(\/.*)?$/);
  if (m && isLocale(m[1]) && m[1] !== defaultLocale) return { locale: m[1], path: m[2] || "/" };
  return { locale: defaultLocale, path: pathname };
}
