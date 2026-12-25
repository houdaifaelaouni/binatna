import type { Passenger, TicketLine } from "@/lib/booking/passengers";

/**
 * The names printed on a ticket: the saved passengers, or until the customer
 * names them, the buyer plus "Pasajero 2…n", so a ticket exists from payment on.
 */
export function shownPassengers(line: TicketLine, customerName: string): Passenger[] {
  if (line.passengers.length) return line.passengers;
  return Array.from({ length: line.travellers }, (_, i) => ({
    name: i === 0 ? customerName : `Pasajero ${i + 1}`,
    documentId: null,
  }));
}

/** Share `i` (0-based) of `total` split in `n` parts; leftover cents go to the first seats. */
export function shareCents(total: number, n: number, i: number): number {
  if (n <= 1) return total;
  const base = Math.floor(total / n);
  return base + (i < total - base * n ? 1 : 0);
}

/** One passenger's own ticket: seat X of N, their name, and their share of the price. */
export type PassengerTicket = {
  /** 1-based seat number (passenger position + 1); the QR carries it as `?p=`. */
  seat: number;
  of: number;
  passenger: Passenger;
  /** Price per person, paid online, and cash to pay when boarding. */
  priceCents: number;
  onlineCents: number;
  cashCents: number;
};

/** A trip line split into one ticket per passenger (never one ticket with several names). */
export function passengerTickets(line: TicketLine, customerName: string): PassengerTicket[] {
  const people = shownPassengers(line, customerName);
  const of = Math.max(line.travellers, people.length);
  return people.map((passenger, i) => {
    const priceCents = shareCents(line.totalCents, of, i);
    const onlineCents = shareCents(line.onlineCents, of, i);
    return {
      seat: i + 1,
      of,
      passenger,
      priceCents,
      onlineCents,
      cashCents: priceCents - onlineCents,
    };
  });
}

/**
 * wa.me link that opens WhatsApp on the customer's number with the ticket
 * link already typed. Spanish numbers without a country code get +34.
 */
export function whatsappTicketHref(phone: string | null, message: string): string | null {
  if (!phone) return null;
  let digits = phone.replace(/[^\d+]/g, "");
  if (digits.startsWith("+")) digits = digits.slice(1);
  else if (digits.startsWith("00")) digits = digits.slice(2);
  else if (/^[6789]\d{8}$/.test(digits)) digits = `34${digits}`;
  digits = digits.replace(/\D/g, "");
  if (digits.length < 8) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function ticketWhatsappMessage(b: {
  customerName: string;
  reference: string;
  title: string;
  when: string;
  url: string;
}): string {
  const first = b.customerName.split(" ")[0];
  return [
    `Hola ${first}, aquí tienes tu ticket de Binatna para "${b.title}" (${b.when}).`,
    `Referencia: ${b.reference}`,
    `Descárgalo aquí: ${b.url}`,
    `¡Nos vemos en la excursión!`,
  ].join("\n");
}
