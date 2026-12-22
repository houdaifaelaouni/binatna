import type { TicketBundle, TicketLine } from "@/lib/booking/passengers";
import { checkinUrl } from "@/lib/tickets/codes";
import { passengerTickets, shownPassengers } from "@/lib/tickets/display";
import { meetingMapHref, meetingText } from "@/lib/tickets/maps";
import { site } from "@/lib/site";
import { siteUrl } from "@/lib/seo/site-url";
import { formatTime } from "@/lib/tours/format";

export const BOARDING_MINUTES = 15;
const TZ = "Europe/Madrid";

/** Everything a wallet pass shows, the same facts as the PDF ticket. */
export type PassData = {
  serial: string;
  reference: string;
  title: string;
  startsAt: string;
  endsAt: string | null;
  boardingAt: string;
  dateLabel: string;
  boardingTime: string;
  departureTime: string;
  returnTime: string | null;
  holder: string;
  passengers: string[];
  travellers: number;
  /** Per-passenger pass: seat X of N (its QR boards only that seat). Null = whole booking. */
  seat: { n: number; of: number } | null;
  meetingPoint: string;
  mapsUrl: string;
  mapUrlRaw: string | null;
  qr: string;
  ticketUrl: string;
  coverUrl: string | null;
  contact: string;
};

const absolute = (url: string | null) =>
  !url ? null : url.startsWith("/") ? `${siteUrl()}${url}` : url;

export function passData(bundle: TicketBundle, line: TicketLine, seat?: number | null): PassData {
  const one = seat
    ? passengerTickets(line, bundle.booking.customerName).find((t) => t.seat === seat)
    : undefined;
  const passengers = one
    ? [one.passenger.name]
    : shownPassengers(line, bundle.booking.customerName).map((p) => p.name);
  const boardingAt = new Date(Date.parse(line.startsAt) - BOARDING_MINUTES * 60_000).toISOString();
  const dateLabel = new Intl.DateTimeFormat("es-ES", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: TZ,
  })
    .format(new Date(line.startsAt))
    .replace(/\./g, "");
  return {
    serial: `${line.reference}-${line.bookingId.slice(0, 8)}${one ? `-p${one.seat}` : ""}`,
    reference: line.reference,
    title: line.title,
    startsAt: line.startsAt,
    endsAt: line.endsAt,
    boardingAt,
    dateLabel,
    boardingTime: formatTime(boardingAt),
    departureTime: formatTime(line.startsAt),
    returnTime: line.endsAt ? formatTime(line.endsAt) : null,
    holder: passengers[0] ?? bundle.booking.customerName,
    passengers,
    travellers: one ? 1 : line.travellers,
    seat: one ? { n: one.seat, of: one.of } : null,
    meetingPoint: meetingText(line),
    mapsUrl: meetingMapHref(line),
    mapUrlRaw: line.mapUrl,
    qr: checkinUrl(line.reference, one?.seat),
    ticketUrl: `${siteUrl()}/reservar/ticket?id=${bundle.booking.id}`,
    coverUrl: absolute(line.coverUrl),
    contact: `WhatsApp ${site.phoneDisplay} (solo mensajes)`,
  };
}
