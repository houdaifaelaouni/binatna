import type { Locale } from "@/lib/i18n/config";

const TZ = "Europe/Madrid";

/** Intl tag per site language; dates and prices follow the visitor's language. */
export const INTL: Record<Locale, string> = {
  es: "es-ES",
  ar: "ar-MA-u-nu-latn",
  arb: "ar-u-nu-latn",
  fr: "fr-FR",
  en: "en-GB",
};

export function formatPrice(cents: number, locale: Locale = "es"): string {
  const euros = cents / 100;
  return new Intl.NumberFormat(INTL[locale], {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: Number.isInteger(euros) ? 0 : 2,
  }).format(euros);
}

/** "domingo, 15 de noviembre de 2026" */
export function formatDateLong(iso: string, locale: Locale = "es"): string {
  return new Intl.DateTimeFormat(INTL[locale], {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: TZ,
  }).format(new Date(iso));
}

/** "dom, 15 nov" */
export function formatDateShort(iso: string, locale: Locale = "es"): string {
  return new Intl.DateTimeFormat(INTL[locale], {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: TZ,
  }).format(new Date(iso));
}

/** "sáb, 2 ene · dom, 3 ene": every open date, so no single date looks like the only one. */
export function formatDateList(isos: string[], locale: Locale = "es"): string {
  const shown = isos.slice(0, 3).map((iso) => formatDateShort(iso, locale));
  return isos.length > 3 ? `${shown.join(" · ")} · +${isos.length - 3}` : shown.join(" · ");
}

/**
 * A departure whose time is not fixed yet (owner 2026-12-28: "remove the
 * departure times until I give them to you") is saved with its start at
 * second :01 (e.g. 09:00:01). Every place that prints the time then shows
 * "por confirmar" instead of 09:00; setting the real time (seconds :00) in
 * the admin brings the time back everywhere.
 */
export function isTimeTbc(iso: string): boolean {
  const d = new Date(iso);
  return d.getUTCSeconds() === 1 && d.getUTCMilliseconds() === 0;
}

const TIME_TBC: Record<Locale, string> = {
  es: "hora por confirmar",
  ar: "الساعة باقي ما تأكدات",
  arb: "الساعة لم تُحدَّد بعد",
  fr: "heure à confirmer",
  en: "time to be confirmed",
};

/** "08:00", or "hora por confirmar" for a time that is not fixed yet. */
export function formatTime(iso: string, locale: Locale = "es"): string {
  if (isTimeTbc(iso)) return TIME_TBC[locale];
  return new Intl.DateTimeFormat(INTL[locale], {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: TZ,
  }).format(new Date(iso));
}

/** Month number (1-12) of an instant in Madrid time. */
export function madridMonth(iso: string): number {
  return Number(
    new Intl.DateTimeFormat("en-GB", { month: "numeric", timeZone: TZ }).format(new Date(iso)),
  );
}

/** Length of a departure in minutes, or null when the return time is unknown. */
export function departureMinutes(d: { startsAt: string; endsAt: string | null }): number | null {
  if (!d.endsAt) return null;
  return Math.round((Date.parse(d.endsAt) - Date.parse(d.startsAt)) / 60_000);
}

/** "10 h 30 min" */
export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

/** Day number and short month ("15", "nov") for the circular date cells. */
export function dateParts(iso: string, locale: Locale = "es"): { day: string; month: string } {
  const parts = new Intl.DateTimeFormat(INTL[locale], {
    day: "numeric",
    month: "short",
    timeZone: TZ,
  }).formatToParts(new Date(iso));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return { day: get("day"), month: get("month").replace(".", "") };
}

/**
 * Card line for the next departure: "Próxima salida: sáb, 16 ene a las 08:00",
 * or "Próxima salida: sáb, 16 ene · hora por confirmar" while the time is not
 * fixed (avoids "a las hora por confirmar").
 */
export function nextDepartureLine(
  t: (text: string, vars?: Record<string, string | number>) => string,
  iso: string,
  locale: Locale = "es",
): string {
  const date = formatDateShort(iso, locale);
  const time = formatTime(iso, locale);
  return isTimeTbc(iso)
    ? `${t("Próxima salida:")} ${date} · ${time}`
    : t("Próxima salida: {date} a las {time}", { date, time });
}
