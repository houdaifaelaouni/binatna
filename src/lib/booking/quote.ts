/**
 * Server-side pricing. The only inputs are the departure as stored in the
 * database and the traveller count; nothing price-related is read from the
 * client.
 */
export type QuotableDeparture = {
  priceCents: number;
  capacity: number;
  seatsTaken: number;
  status: "open" | "sold_out" | "cancelled";
  startsAt: string;
  tourPublished: boolean;
  /** Deposit paid online per person; null = full price online (owner plan, stage 7). */
  depositCents?: number | null;
};

export type Quote =
  | {
      ok: true;
      unitCents: number;
      travellers: number;
      totalCents: number;
      /** Due online now: the deposit for every traveller, or null when everything is paid online. */
      depositTotalCents: number | null;
      seatsLeft: number;
    }
  | {
      ok: false;
      reason: "not_bookable" | "past" | "sold_out" | "not_enough_seats";
      seatsLeft: number;
    };

export function quoteDeparture(d: QuotableDeparture, travellers: number, now = Date.now()): Quote {
  const seatsLeft = Math.max(d.capacity - d.seatsTaken, 0);
  if (!d.tourPublished || d.status === "cancelled")
    return { ok: false, reason: "not_bookable", seatsLeft };
  if (Date.parse(d.startsAt) <= now) return { ok: false, reason: "past", seatsLeft };
  if (d.status === "sold_out" || seatsLeft === 0)
    return { ok: false, reason: "sold_out", seatsLeft };
  if (travellers > seatsLeft) return { ok: false, reason: "not_enough_seats", seatsLeft };
  return {
    ok: true,
    unitCents: d.priceCents,
    travellers,
    totalCents: d.priceCents * travellers,
    depositTotalCents: depositDue(d.depositCents, d.priceCents, travellers),
    seatsLeft,
  };
}

/** Deposit for the group, never more than the price; null when the departure takes no deposit. */
export function depositDue(
  depositCents: number | null | undefined,
  priceCents: number,
  travellers: number,
): number | null {
  if (!depositCents || depositCents <= 0 || depositCents >= priceCents) return null;
  return depositCents * travellers;
}

/** What is charged online for a booking: its deposit, or the whole price. */
export const onlineCents = (b: { total_cents: number; deposit_cents?: number | null }) =>
  b.deposit_cents && b.deposit_cents < b.total_cents ? b.deposit_cents : b.total_cents;

/** Left to pay in cash on the day (0 when everything was paid online). */
export const cashCents = (b: { total_cents: number; deposit_cents?: number | null }) =>
  b.total_cents - onlineCents(b);

export const QUOTE_ERRORS: Record<Exclude<Quote, { ok: true }>["reason"], string> = {
  not_bookable: "Esta salida ya no está disponible.",
  past: "Esta salida ya ha pasado.",
  sold_out: "Esta salida está completa.",
  not_enough_seats: "No quedan plazas suficientes para tu grupo en esta salida.",
};
