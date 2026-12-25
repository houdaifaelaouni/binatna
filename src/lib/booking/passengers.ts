import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { getTourCovers } from "@/lib/tours/queries";
import type { BookingDetails } from "./details";

export type Passenger = { name: string; documentId: string | null };

/** One booking line (trip): a single booking, or every line of a paid cart. */
export type TicketLine = {
  bookingId: string;
  reference: string;
  slug: string;
  title: string;
  startsAt: string;
  endsAt: string | null;
  travellers: number;
  meetingPoint: string | null;
  /** The tour's Google Maps link for the meeting point (admin > excursión). */
  mapUrl: string | null;
  /** The tour's cover photo (site-relative or absolute URL), for the ticket header. */
  coverUrl: string | null;
  passengers: Passenger[];
  /** What the line costs in total and what was charged online (the rest is cash). */
  totalCents: number;
  onlineCents: number;
};

export type TicketBundle = {
  booking: BookingDetails;
  lines: TicketLine[];
  completedAt: string | null;
};

/**
 * The lines a paid booking's tickets cover, with the passengers saved so far.
 * The caller has already checked the booking id came from the customer's link.
 */
export async function getTicketBundle(booking: BookingDetails): Promise<TicketBundle> {
  const base = booking.cart
    ? booking.cart.lines.map((l) => ({
        bookingId: l.id,
        reference: l.reference,
        slug: l.slug,
        title: l.title,
        startsAt: l.startsAt,
        endsAt: l.endsAt,
        travellers: l.travellers,
        meetingPoint: l.meetingPoint,
        mapUrl: l.mapUrl,
        totalCents: l.totalCents,
        onlineCents: l.onlineCents,
      }))
    : [
        {
          bookingId: booking.id,
          reference: booking.reference,
          slug: booking.tour.slug,
          title: booking.tour.title,
          startsAt: booking.departure.startsAt,
          endsAt: booking.departure.endsAt,
          travellers: booking.travellers,
          meetingPoint: booking.tour.meetingPoint,
          mapUrl: booking.tour.mapUrl,
          totalCents: booking.totalCents,
          onlineCents: booking.onlineCents,
        },
      ];
  const ids = base.map((l) => l.bookingId);
  const db = createAdminClient();
  const [{ data: rows, error }, { data: anchor, error: anchorError }, covers] = await Promise.all([
    db
      .from("booking_travellers")
      .select("booking_id, name, document_id, position")
      .in("booking_id", ids)
      .order("position"),
    db.from("bookings").select("passengers_completed_at").eq("id", booking.id).maybeSingle(),
    getTourCovers([...new Set(base.map((l) => l.slug))]).catch(
      () => ({}) as Record<string, string>,
    ),
  ]);
  if (error) throw new Error(`Failed to load passengers: ${error.message}`);
  if (anchorError) throw new Error(`Failed to load booking: ${anchorError.message}`);
  const lines = base.map((l) => ({
    ...l,
    coverUrl: covers[l.slug] ?? null,
    passengers: (rows ?? [])
      .filter((r) => r.booking_id === l.bookingId)
      .map((r) => ({ name: r.name, documentId: r.document_id })),
  }));
  return { booking, lines, completedAt: anchor?.passengers_completed_at ?? null };
}

/**
 * Makes sure a booking has one traveller row per seat (buyer + "Pasajero n")
 * so it can be boarded before the customer names anyone. Never overwrites.
 */
export async function ensureTravellerRows(booking: {
  id: string;
  travellers: number;
  customerName: string;
}): Promise<void> {
  const db = createAdminClient();
  const { count, error } = await db
    .from("booking_travellers")
    .select("id", { count: "exact", head: true })
    .eq("booking_id", booking.id);
  if (error) throw new Error(`Failed to count passengers: ${error.message}`);
  if ((count ?? 0) > 0) return;
  const rows = Array.from({ length: booking.travellers }, (_, i) => ({
    booking_id: booking.id,
    name: i === 0 ? booking.customerName : `Pasajero ${i + 1}`,
    position: i,
  }));
  const ins = await db.from("booking_travellers").insert(rows);
  if (ins.error) throw new Error(`Failed to add passengers: ${ins.error.message}`);
}
