import "server-only";
import { ensureTravellerRows } from "@/lib/booking/passengers";
import { cashCents } from "@/lib/booking/quote";
import { createAdminClient } from "@/lib/supabase/admin";

export type BoardingBooking = {
  id: string;
  reference: string;
  customerName: string;
  travellers: number;
  boarded: number;
  /** Cents to collect in cash when the booking only paid a deposit online. */
  cashCents: number;
};

export type DepartureBoard = {
  id: string;
  title: string;
  startsAt: string;
  bookings: BoardingBooking[];
  /** Seats sold (paid), passengers on board, still to board. */
  totals: { tickets: number; bookings: number; boarded: number; pending: number };
};

/** Paid bookings of a departure with how many of each are on board. */
export async function getDepartureBoard(departureId: string): Promise<DepartureBoard | null> {
  const db = createAdminClient();
  const { data: dep } = await db
    .from("tour_departures")
    .select("id, starts_at, tours!inner(title)")
    .eq("id", departureId)
    .maybeSingle();
  if (!dep) return null;
  const { data, error } = await db
    .from("bookings")
    .select(
      "id, reference, customer_name, travellers, total_cents, deposit_cents, booking_travellers(checked_in_at)",
    )
    .eq("departure_id", departureId)
    .eq("status", "paid")
    .order("customer_name");
  if (error) throw new Error(`Failed to load bookings: ${error.message}`);
  const bookings = (data ?? []).map((b) => ({
    id: b.id,
    reference: b.reference,
    customerName: b.customer_name,
    travellers: b.travellers,
    boarded: Math.min(b.travellers, b.booking_travellers.filter((t) => t.checked_in_at).length),
    cashCents: cashCents(b),
  }));
  const tickets = bookings.reduce((n, b) => n + b.travellers, 0);
  const boarded = bookings.reduce((n, b) => n + b.boarded, 0);
  return {
    id: dep.id,
    title: dep.tours.title,
    startsAt: dep.starts_at,
    bookings,
    totals: { tickets, bookings: bookings.length, boarded, pending: tickets - boarded },
  };
}

export type BoardResult =
  | {
      status: "boarded" | "already" | "undone";
      reference: string;
      name: string;
      /** People this scan covers: the whole booking, or 1 for a seat. */
      travellers: number;
      /** Seat scanned (per-passenger QR) and the booking's size; null = whole booking. */
      seat: number | null;
      of: number;
      cashCents: number;
    }
  | {
      status: "not_found" | "not_paid" | "other_departure";
      reference: string | null;
      detail?: string;
    };

/** One seat's share of a booking's cash, so the driver collects per person. */
const seatCash = (cash: number, travellers: number) =>
  travellers > 0 ? Math.round(cash / travellers) : cash;

/**
 * Boards a scanned ticket, or undoes it. Checks the ticket belongs to this
 * departure and is paid. A per-passenger QR (`seat`, 1-based) boards only
 * that passenger; an old one-per-booking QR (no seat) boards everyone.
 */
export async function boardBooking(
  departureId: string,
  reference: string,
  options: { undo?: boolean; by?: string | null; seat?: number | null } = {},
): Promise<BoardResult> {
  const db = createAdminClient();
  const { data: b } = await db
    .from("bookings")
    .select(
      "id, reference, status, customer_name, travellers, total_cents, deposit_cents, departure_id, tour_departures!inner(starts_at, tours!inner(title)), booking_travellers(position, name, checked_in_at)",
    )
    .eq("reference", reference)
    .maybeSingle();
  if (!b) return { status: "not_found", reference };
  if (b.status !== "paid") return { status: "not_paid", reference };
  if (b.departure_id !== departureId)
    return {
      status: "other_departure",
      reference,
      detail: `${b.tour_departures.tours.title} · ${b.tour_departures.starts_at}`,
    };
  const seat = options.seat ?? null;
  if (seat !== null && seat > b.travellers)
    return { status: "not_found", reference, detail: `Billete ${seat} de ${b.travellers}` };

  await ensureTravellerRows({ id: b.id, travellers: b.travellers, customerName: b.customer_name });

  if (seat !== null) {
    // Rows may have just been created: read this seat fresh.
    const { data: row } = await db
      .from("booking_travellers")
      .select("id, name, checked_in_at")
      .eq("booking_id", b.id)
      .eq("position", seat - 1)
      .maybeSingle();
    if (!row) return { status: "not_found", reference, detail: `Billete ${seat}` };
    const base = {
      reference: b.reference,
      name: row.name,
      travellers: 1,
      seat,
      of: b.travellers,
      cashCents: seatCash(cashCents(b), b.travellers),
    };
    if (!options.undo && row.checked_in_at) return { status: "already", ...base };
    const { error } = await db
      .from("booking_travellers")
      .update(
        options.undo
          ? { checked_in_at: null, checked_in_by: null }
          : { checked_in_at: new Date().toISOString(), checked_in_by: options.by ?? null },
      )
      .eq("id", row.id);
    if (error) throw new Error(`Failed to update boarding: ${error.message}`);
    return { status: options.undo ? "undone" : "boarded", ...base };
  }

  const base = {
    reference: b.reference,
    name: b.customer_name,
    travellers: b.travellers,
    seat: null,
    of: b.travellers,
    cashCents: cashCents(b),
  };
  if (
    !options.undo &&
    b.booking_travellers.length >= b.travellers &&
    b.booking_travellers.every((t) => t.checked_in_at)
  ) {
    return { status: "already", ...base };
  }
  let q = db
    .from("booking_travellers")
    .update(
      options.undo
        ? { checked_in_at: null, checked_in_by: null }
        : { checked_in_at: new Date().toISOString(), checked_in_by: options.by ?? null },
    )
    .eq("booking_id", b.id);
  q = options.undo ? q.not("checked_in_at", "is", null) : q.is("checked_in_at", null);
  const { error } = await q;
  if (error) throw new Error(`Failed to update boarding: ${error.message}`);
  return { status: options.undo ? "undone" : "boarded", ...base };
}
