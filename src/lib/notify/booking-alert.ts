import "server-only";
import { getBookingDetails } from "@/lib/booking/details";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatDateShort } from "@/lib/tours/format";
import { sendPush, type PushMessage } from "./push";

const seatWord = (n: number) => (n === 1 ? "1 plaza" : `${n} plazas`);
type Dep = { capacity: number; seats_taken: number; status: string };
const leftText = (d: Dep) => {
  const left = Math.max(d.capacity - d.seats_taken, 0);
  return left === 0 || d.status === "sold_out" ? "COMPLETA 🔴" : `quedan ${left} de ${d.capacity}`;
};
/** "Pas de la Casa: un día de nieve y compras" → "Pas de la Casa" */
const shortTitle = (title: string) => title.split(":")[0].trim();

/**
 * The alert for one paid booking: who booked how many seats on which trip,
 * how many are sold and left on it, then every other upcoming departure
 * with its seats left.
 */
export async function bookingAlert(bookingId: string): Promise<PushMessage | null> {
  const booking = await getBookingDetails({ id: bookingId });
  if (!booking) return null;
  const { data: upcoming } = await createAdminClient()
    .from("tour_departures")
    .select("id, starts_at, capacity, seats_taken, status, tours!inner(title)")
    .gt("starts_at", new Date().toISOString())
    .neq("status", "cancelled")
    .eq("tours.status", "published")
    .order("starts_at");
  const deps = upcoming ?? [];
  const own = deps.find((d) => d.id === booking.departure.id);
  const day = formatDateShort(booking.departure.startsAt);
  const seats = seatWord(booking.travellers);

  // Same layout as Tripcelona's alert: title, who, trip, sold/left; then the other trips.
  const title = `Binatna · Nueva reserva (${seats})`;
  const lines = [
    `${booking.customerName} ha reservado ${seats}`,
    `${shortTitle(booking.tour.title)} · ${day}`,
  ];
  if (own) {
    const left = Math.max(own.capacity - own.seats_taken, 0);
    lines.push(
      left === 0 || own.status === "sold_out"
        ? `Vendidas ${own.seats_taken} de ${own.capacity} · COMPLETA 🔴`
        : `Vendidas ${own.seats_taken} de ${own.capacity} · quedan ${left}`,
    );
  }

  const others = deps.filter((d) => d.id !== booking.departure.id);
  if (others.length) {
    lines.push("", "Otras salidas:");
    for (const d of others) {
      lines.push(
        `• ${shortTitle(d.tours.title)} (${formatDateShort(d.starts_at)}): ${leftText(d)}`,
      );
    }
  }
  return {
    title,
    body: lines.join("\n"),
    url: `/admin/reservas/${booking.id}`,
    tag: booking.reference,
  };
}

/** Phone alert for each paid booking. Never throws: a failed alert must not break a payment. */
export async function notifyBookingsPaid(ids: string[]) {
  for (const id of ids) {
    try {
      const alert = await bookingAlert(id);
      if (alert) await sendPush(alert);
    } catch (error) {
      console.error(`[push] alert for booking ${id} failed`, error);
    }
  }
}
