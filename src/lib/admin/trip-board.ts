import "server-only";
import type { createClient } from "@/lib/supabase/server";

type Db = Awaited<ReturnType<typeof createClient>>;

export type BoardTrip = {
  id: string;
  title: string;
  startsAt: string;
  capacity: number;
  /** Passengers with a paid booking (what the passenger list shows). */
  passengers: number;
  /** Closed by hand or full: shown as "Completo" even if paid in cash outside the system. */
  full: boolean;
  /** Closed with nobody in the system: sold outside it (cash, WhatsApp). */
  offline: boolean;
};

/** Upcoming departures that still run, soonest first, with their passenger count. */
export async function loadTripBoard(db: Db): Promise<BoardTrip[]> {
  const { data: departures } = await db
    .from("tour_departures")
    .select("id, starts_at, capacity, status, tours(title)")
    .neq("status", "cancelled")
    .gte("starts_at", new Date(Date.now() - 12 * 3600e3).toISOString())
    .order("starts_at")
    .limit(30);
  const list = departures ?? [];
  if (!list.length) return [];
  const { data: bookings } = await db
    .from("bookings")
    .select("departure_id, travellers")
    .eq("status", "paid")
    .in(
      "departure_id",
      list.map((d) => d.id),
    );
  const count = new Map<string, number>();
  for (const b of bookings ?? [])
    count.set(b.departure_id, (count.get(b.departure_id) ?? 0) + b.travellers);
  const trips = list.map((d) => {
    const passengers = count.get(d.id) ?? 0;
    return {
      id: d.id,
      title: d.tours?.title ?? "Excursión",
      startsAt: d.starts_at,
      capacity: d.capacity,
      passengers,
      full: d.status === "sold_out" || passengers >= d.capacity,
      offline: d.status === "sold_out" && passengers === 0,
    };
  });
  return sortBoard(trips);
}

/**
 * Owner's order: trips still filling first, then full ones (incl. "Reservado
 * offline"); nearest date first inside each group.
 */
export function sortBoard<T extends { full: boolean; startsAt: string }>(trips: T[]): T[] {
  return [...trips].sort(
    (a, b) => Number(a.full) - Number(b.full) || a.startsAt.localeCompare(b.startsAt),
  );
}

/**
 * Colour of "22/54": green while there is room, orange from about 40/54
 * (74 %), red from about 50/54 (92 %). Same proportions for any bus size.
 */
export function fillTone(passengers: number, capacity: number, full = false) {
  if (full || capacity <= 0) return "red" as const;
  const ratio = passengers / capacity;
  if (ratio >= 50 / 54) return "red" as const;
  if (ratio >= 40 / 54) return "orange" as const;
  return "green" as const;
}
