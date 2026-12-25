import type { SupabaseClient } from "@supabase/supabase-js";
import { displayPhone } from "@/lib/admin/phone";
import { pickupPlace } from "@/lib/booking/pickup";
import type { Database } from "@/lib/supabase/database.types";

export type TripPassenger = {
  n: number;
  name: string;
  phone: string | null;
  place: string | null;
  email: string | null;
  ticketHref: string;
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
        "id, reference, customer_name, email, phone, travellers, pickup_point, created_at, booking_travellers(name, phone, position)",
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
    for (let i = 0; i < b.travellers; i++) {
      const t = byPos.get(i);
      rows.push({
        n: rows.length + 1,
        name:
          t?.name?.trim() ||
          (i === 0 ? b.customer_name : `Pasajero ${i + 1} de ${b.customer_name}`),
        phone: displayPhone(t?.phone || (i === 0 ? b.phone : null)),
        place,
        email: i === 0 ? b.email : null,
        ticketHref: `/admin/exportar/ticket/${b.id}?p=${i + 1}&ref=${encodeURIComponent(b.reference)}`,
      });
    }
  }
  return { dep, rows };
}
