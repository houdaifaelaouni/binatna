import type { Locale } from "./config";

/**
 * The language a visitor picked in the language picker. Set only by that
 * picker (never automatically), so the next visit opens in the chosen
 * language instead of the phone's. New name: the old "bn_lang" cookie was
 * set on every page view and would hide the phone language.
 */
export const LANG_COOKIE = "bn_lang_choice";

/** Saves the visitor's choice for a year (client side, before navigating). */
export function rememberLocale(locale: Locale) {
  document.cookie = `${LANG_COOKIE}=${locale}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
}
