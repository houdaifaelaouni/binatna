import type { SupabaseClient } from "@supabase/supabase-js";
import { displayPhone } from "@/lib/admin/phone";
import { cashCents } from "@/lib/booking/quote";
import { pickupPlace } from "@/lib/booking/pickup";
import type { Database } from "@/lib/supabase/database.types";

export type TripPassenger = {
  n: number;
  name: string;
  phone: string | null;
  place: string | null;
  email: string | null;
  ticketHref: string;
  /** Cash this seat still pays on the day (booking's cash split per person). */
  cashCents: number;
};

/** One departure and its paid passengers, one row per seat, in booking order. */
export async function loadTripPassengers(db: SupabaseClient<Database>, id: string) {
  const [{ data: dep }, { data: bookings }] = await Promise.all([
    db
      .from("tour_departures")
      .select("id, starts_at, capacity, status, tours(title, slug)")
      .eq("id", id)
      .maybeSingle(),
    db
      .from("bookings")
      .select(
        "id, reference, customer_name, email, phone, travellers, pickup_point, total_cents, deposit_cents, created_at, booking_travellers(name, phone, position)",
      )
      .eq("departure_id", id)
      .eq("status", "paid")
      .order("created_at"),
  ]);
  if (!dep) return null;

  const rows: TripPassenger[] = [];
  for (const b of bookings ?? []) {
    const byPos = new Map(b.booking_travellers.map((t) => [t.position, t]));
    const place = b.pickup_point ? pickupPlace(b.pickup_point) : null;
    const cash = cashCents(b);
    const seats = Math.max(b.travellers, 1);
    // Cash split per seat; leftover cents go to the first seats.
    const each = Math.floor(cash / seats);
    const extra = cash - each * seats;
    for (let i = 0; i < b.travellers; i++) {
      const t = byPos.get(i);
      rows.push({
        n: rows.length + 1,
        name:
          t?.name?.trim() || (i === 0 ? b.customer_name : `Viajero ${i + 1} de ${b.customer_name}`),
        phone: displayPhone(t?.phone || (i === 0 ? b.phone : null)),
        place,
        email: i === 0 ? b.email : null,
        ticketHref: `/admin/exportar/ticket/${b.id}?p=${i + 1}&ref=${encodeURIComponent(b.reference)}`,
        cashCents: each + (i < extra ? 1 : 0),
      });
    }
  }
  return { dep, rows };
}
