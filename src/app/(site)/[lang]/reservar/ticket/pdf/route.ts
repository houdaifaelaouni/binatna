import { getBookingDetails } from "@/lib/booking/details";
import { getTicketBundle } from "@/lib/booking/passengers";
import { parseSeat } from "@/lib/tickets/codes";
import { buildTicketPdf } from "@/lib/tickets/pdf";
import { walletAvailability } from "@/lib/wallet/config";

/**
 * The e-ticket PDF of a paid booking; the unguessable booking id is the key.
 * Without `p`: every passenger's ticket, one page each ("Descargar todos").
 * With `p=N` (and `ref` for a cart line): only passenger N's ticket.
 */
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const booking = await getBookingDetails({ id: q.get("id") ?? "" });
  if (!booking || booking.status !== "paid") return new Response("Not found", { status: 404 });
  const seat = parseSeat(q.get("p"));
  const reference = q.get("ref");
  const [bundle, wallet] = await Promise.all([getTicketBundle(booking), walletAvailability()]);
  const pdf = await buildTicketPdf(bundle, wallet, { reference, seat });
  if (!pdf) return new Response("Not found", { status: 404 });
  const name = seat
    ? `binatna-ticket-${reference && reference !== booking.reference ? reference : booking.reference}-${seat}.pdf`
    : `binatna-ticket-${booking.reference}.pdf`;
  return new Response(Buffer.from(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${name}"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
