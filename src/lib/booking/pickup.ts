/**
 * Boarding points (tours.pickup_points): one line per point, e.g.
 * "Mataró · 08:30 · Estació de Mataró (Renfe)". The first HH:MM in the line is
 * that point's departure time; the customer's ticket uses it instead of the
 * departure's own time (which is the first point's).
 */

const TIME = /\b([01]?\d|2[0-3])[:.h]([0-5]\d)\b/;

/** Minutes after midnight of the line's time, or null when it has none. */
export function pickupMinutes(point: string): number | null {
  const m = point.match(TIME);
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

function madridMinutes(iso: string): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Madrid",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(iso));
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  return get("hour") * 60 + get("minute");
}

/** The departure time moved to the chosen point's own time (same day, Madrid). */
export function pickupStartsAt(startsAt: string, point: string | null | undefined): string {
  const target = point ? pickupMinutes(point) : null;
  if (target === null) return startsAt;
  const diff = target - madridMinutes(startsAt);
  // Only same-morning offsets make sense; anything else is a typo in the line.
  if (Math.abs(diff) > 6 * 60) return startsAt;
  return new Date(Date.parse(startsAt) + diff * 60_000).toISOString();
}

/** Google Maps search for the point, without the time. */
export function pickupMapUrl(point: string): string {
  const place = point
    .replace(TIME, "")
    .replace(/(\s*·\s*)+/g, " · ")
    .replace(/^\s*·\s*|\s*·\s*$/g, "")
    .trim();
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`;
}

/** Valid string lines of a jsonb pickup_points value. */
export function pickupList(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((v): v is string => typeof v === "string" && v.trim() !== "")
    : [];
}
