/**
 * Boarding points (tours.pickup_points): one line per point, e.g.
 * "Mataró · 08:30 · Estació de Mataró (Renfe)". The first HH:MM in the line is
 * that point's departure time; the customer's ticket uses it instead of the
 * departure's own time (which is the first point's). An https link in the
 * line (e.g. a Google Maps link to the exact spot) is the point's map button
 * and is not shown as text.
 */

const LINK = /https:\/\/\S+/;
/**
 * Ticket-only detail in square brackets, e.g. "Estación del Norte [andén 1]"
 * (owner 2026-12-28): tickets, emails and staff lists show it, the public
 * trip page and checkout don't.
 */
const TICKET_ONLY = /\s*\[([^\]]*)\]/g;

function withoutLink(point: string): string {
  return point
    .replace(LINK, "")
    .replace(/(\s*·\s*)+$/, "")
    .trim();
}

/** The line as the customer's ticket reads it: without the map link, with any [detail] as ", detail". */
export function pickupLabel(point: string): string {
  return withoutLink(point).replace(TICKET_ONLY, (_, detail: string) =>
    detail.trim() ? `, ${detail.trim()}` : "",
  );
}

/** The line as the public site shows it: without the map link or any [ticket-only] detail. */
export function pickupSiteLabel(point: string): string {
  return withoutLink(point).replace(TICKET_ONLY, "").replace(/\s+·/g, " ·").trim();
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
  const place = pickupSiteLabel(point)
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

export type DepartureStop = {
  /** Town the coach leaves from, e.g. "Barcelona" or "Mataró". */
  city: string;
  /** "08:30", or null when the line has no time. */
  time: string | null;
  /** The exact spot, e.g. "Parada al lado de Plaça de Catalunya". */
  place: string;
  /** Google Maps link of that spot. */
  mapUrl: string;
};

export type DepartureCity = { city: string; time: string | null; stops: DepartureStop[] };

/**
 * Departure points of a trip grouped by town, for the "Salida: Barcelona y
 * Mataró" block (owner 2026-12-23). Uses pickup_points lines
 * ("Mataró · 08:30 · Estación de Servicio Repsol · https://…"); a trip with
 * none falls back to its single meeting point ("Spot, Barcelona" + map_url).
 */
export function departureCities(tour: {
  pickupPoints: string[];
  meetingPoint: string | null;
  mapUrl: string | null;
  fallbackPoint: string;
  fallbackMapUrl: string;
}): DepartureCity[] {
  const stops: DepartureStop[] = tour.pickupPoints.map((line) => {
    const parts = pickupSiteLabel(line)
      .split("·")
      .map((p) => p.trim())
      .filter(Boolean);
    const timeAt = parts.findIndex((p) => TIME.test(p) && p.length <= 6);
    const time = timeAt >= 0 ? parts[timeAt]!.match(TIME)![0].replace(/[.h]/, ":") : null;
    const rest = parts.filter((_, i) => i !== timeAt);
    const city = rest[0] ?? line;
    const place = rest.slice(1).join(" · ") || city;
    return { city, time, place, mapUrl: pickupMapUrl(line) };
  });

  if (stops.length === 0) {
    const meeting = tour.meetingPoint?.trim() || tour.fallbackPoint;
    const pieces = meeting.split(",").map((p) => p.trim());
    const city = pieces.length > 1 ? pieces[pieces.length - 1]! : "Barcelona";
    const place = pieces.length > 1 ? pieces.slice(0, -1).join(", ") : meeting;
    stops.push({
      city,
      time: null,
      place,
      mapUrl: tour.mapUrl ?? (tour.meetingPoint ? pickupMapUrl(meeting) : tour.fallbackMapUrl),
    });
  }

  const cities: DepartureCity[] = [];
  for (const stop of stops) {
    const found = cities.find((c) => c.city === stop.city);
    if (found) found.stops.push(stop);
    else cities.push({ city: stop.city, time: stop.time, stops: [stop] });
  }
  return cities;
}

/** Towns of a trip's boarding points, in order, without repeats ("Barcelona", "Mataró"). */
export function pickupTowns(pickupPoints: string[]): string[] {
  if (pickupPoints.length === 0) return [];
  const cities = departureCities({
    pickupPoints,
    meetingPoint: null,
    mapUrl: null,
    fallbackPoint: "",
    fallbackMapUrl: "",
  });
  return cities.map((c) => c.city);
}
