import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { onlineCents } from "./quote";
import { pickupLabel, pickupList, pickupMapUrl, pickupStartsAt } from "./pickup";

export type BookingDetails = {
  id: string;
  reference: string;
  status: "pending" | "paid" | "cancelled" | "refunded";
  customerName: string;
  email: string;
  phone: string | null;
  travellers: number;
  totalCents: number;
  /** Charged online: the deposit, or totalCents when there is none. The rest is paid in cash. */
  onlineCents: number;
  pickupNote: string | null;
  /** Boarding point the customer chose (trips with several points). */
  pickupPoint: string | null;
  /** Set when the booking is part of a cart paid in one payment (all lines, anchor included). */
  cart: { lines: CartBookingLine[]; totalCents: number; onlineCents: number } | null;
  departure: { id: string; startsAt: string; endsAt: string | null; status: string };
  tour: {
    slug: string;
    title: string;
    meetingPoint: string | null;
    mapUrl: string | null;
    packingList: string[];
    durationMinutes: number | null;
    /** Every boarding point of the trip (empty = only meetingPoint). */
    pickupPoints: string[];
  };
};

export type CartBookingLine = {
  id: string;
  reference: string;
  slug: string;
  title: string;
  startsAt: string;
  travellers: number;
  totalCents: number;
  onlineCents: number;
  endsAt: string | null;
  meetingPoint: string | null;
  mapUrl: string | null;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function strings(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];
}

/**
 * A booking with its departure and tour. Reads with the service role, so the
 * caller must only pass ids that came from the customer's own link (the
 * unguessable uuid) or from trusted server code.
 */
export async function getBookingDetails(
  by: { id: string } | { reference: string },
): Promise<BookingDetails | null> {
  if ("id" in by && !UUID.test(by.id)) return null;
  const query = createAdminClient()
    .from("bookings")
    .select(
      `id, reference, status, cart_id, customer_name, email, phone, travellers, total_cents, deposit_cents, pickup_note, pickup_point,
       tour_departures!inner(id, starts_at, ends_at, status, meeting_point, map_url, pickup_points,
         tours!inner(slug, title, meeting_point, pickup_points, map_url, packing_list, duration_minutes))`,
    );
  const { data, error } = await (
    "id" in by ? query.eq("id", by.id) : query.eq("reference", by.reference)
  ).maybeSingle();
  if (error) throw new Error(`Failed to load booking: ${error.message}`);
  if (!data) return null;
  const d = data.tour_departures;
  const t = d.tours;
  let cart: BookingDetails["cart"] = null;
  if (data.cart_id) {
    const { data: rows, error: cartError } = await createAdminClient()
      .from("bookings")
      .select(
        "id, reference, travellers, total_cents, deposit_cents, pickup_point, tour_departures!inner(starts_at, ends_at, meeting_point, map_url, tours!inner(slug, title, meeting_point, map_url))",
      )
      .eq("cart_id", data.cart_id)
      .order("created_at");
    if (cartError) throw new Error(`Failed to load cart bookings: ${cartError.message}`);
    const lines = (rows ?? []).map((r) => ({
      id: r.id,
      reference: r.reference,
      slug: r.tour_departures.tours.slug,
      title: r.tour_departures.tours.title,
      startsAt: pickupStartsAt(r.tour_departures.starts_at, r.pickup_point),
      endsAt: r.tour_departures.ends_at,
      travellers: r.travellers,
      totalCents: r.total_cents,
      onlineCents: onlineCents(r),
      meetingPoint: r.pickup_point
        ? pickupLabel(r.pickup_point)
        : (r.tour_departures.meeting_point ?? r.tour_departures.tours.meeting_point),
      mapUrl: r.pickup_point
        ? pickupMapUrl(r.pickup_point)
        : (r.tour_departures.map_url ?? r.tour_departures.tours.map_url),
    }));
    cart = {
      lines,
      totalCents: lines.reduce((n, l) => n + l.totalCents, 0),
      onlineCents: lines.reduce((n, l) => n + l.onlineCents, 0),
    };
  }
  return {
    cart,
    id: data.id,
    reference: data.reference,
    status: data.status,
    customerName: data.customer_name,
    email: data.email,
    phone: data.phone,
    travellers: data.travellers,
    totalCents: data.total_cents,
    onlineCents: onlineCents(data),
    pickupNote: data.pickup_note,
    pickupPoint: data.pickup_point,
    // The customer's own boarding point and time replace the trip's defaults
    // everywhere the booking is shown (ticket, emails, calendar).
    departure: {
      id: d.id,
      startsAt: pickupStartsAt(d.starts_at, data.pickup_point),
      endsAt: d.ends_at,
      status: d.status,
    },
    tour: {
      slug: t.slug,
      title: t.title,
      // A departure's own points (if set) win over the trip's.
      meetingPoint: data.pickup_point
        ? pickupLabel(data.pickup_point)
        : (d.meeting_point ?? t.meeting_point),
      mapUrl: data.pickup_point ? pickupMapUrl(data.pickup_point) : (d.map_url ?? t.map_url),
      pickupPoints: pickupList(d.pickup_points ?? t.pickup_points),
      packingList: strings(t.packing_list),
      durationMinutes: t.duration_minutes,
    },
  };
}
