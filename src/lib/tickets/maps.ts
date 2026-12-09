import { site } from "@/lib/site";

/**
 * Where the "Abrir en Google Maps" button of a ticket goes: the trip's own
 * Maps link (Admin > Excursión > enlace del mapa), else a Maps search for the
 * meeting point text, else the site's default meeting point.
 */
export function meetingMapHref(line: { mapUrl: string | null; meetingPoint: string | null }) {
  const url = line.mapUrl?.trim();
  if (url && /^https:\/\/\S+$/.test(url)) return url;
  if (line.meetingPoint?.trim())
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(line.meetingPoint.trim())}`;
  return site.meetingPointMapHref;
}

/** The meeting point text of a ticket line. */
export const meetingText = (line: { meetingPoint: string | null }) =>
  line.meetingPoint?.trim() || site.meetingPoint;

/**
 * Coordinates when the Maps link carries them (…?q=41.39,2.18 or …/@41.39,2.18,17z).
 * Short links (maps.app.goo.gl) carry none. Used for Apple Wallet's lock-screen hint.
 */
export function mapCoordinates(url: string | null): { latitude: number; longitude: number } | null {
  if (!url) return null;
  const m = url.match(/(?:[?&](?:q|query|ll)=|@)(-?\d{1,2}\.\d+),\s*(-?\d{1,3}\.\d+)/);
  if (!m) return null;
  const latitude = Number(m[1]);
  const longitude = Number(m[2]);
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return null;
  return { latitude, longitude };
}

/** The owner's pin for the Arc de Triomf meeting point (outside Estació del Nord). */
export const DEFAULT_MEETING_COORDS = { latitude: 41.3953346, longitude: 2.1839347 };
