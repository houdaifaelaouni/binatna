/**
 * Boarding points (tours.pickup_points): one line per point, e.g.
 * "Mataró · 08:30 · Estació de Mataró (Renfe)". The first HH:MM in the line is
 * that point's departure time; the customer's ticket uses it instead of the
 * departure's own time (which is the first point's). An https link in the
 * line (e.g. a Google Maps link to the exact spot) is the point's map button
 * and is not shown as text.
 */

const LINK = /https:\/\/\S+/;

/** The line as customers read it: without the map link. */
export function pickupLabel(point: string): string {
  return point
    .replace(LINK, "")
    .replace(/(\s*·\s*)+$/, "")
    .trim();
}

const TIME = /\b([01]?\d|2[0-3])[:.h]([0-5]\d)\b/;

/** Minutes after midnight of the line's time, or null when it has none. */
export function pickupMinutes(point: string): number | null {
  const m = pickupLabel(point).match(TIME);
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

/** The point's own map link, else a Google Maps search for it without the time. */
export function pickupMapUrl(point: string): string {
  const link = point.match(LINK)?.[0];
  if (link) return link;
  const place = pickupLabel(point)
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

/** The point's place, e.g. "Mataró": the line's first part, used to group passengers. */
export function pickupPlace(point: string): string {
  const label = pickupLabel(point);
  return label.split("·")[0].trim() || label;
}

/** Label for bookings that have no boarding point saved. */
export const NO_PICKUP = "Sin punto elegido";
