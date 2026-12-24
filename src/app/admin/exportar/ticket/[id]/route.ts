import { PASSENGER_VIEW } from "@/lib/auth/access";
import { checkStaff } from "@/lib/auth/staff";
import { getBookingDetails } from "@/lib/booking/details";
import { getTicketBundle } from "@/lib/booking/passengers";
import { parseSeat } from "@/lib/tickets/codes";
import { buildTicketPdf } from "@/lib/tickets/pdf";

/**
 * Staff: the e-ticket PDF of any booking, opened in the browser (not
 * downloaded). One page per passenger; `?p=N` (and `ref` in a cart) for one.
 */
export async function GET(request: Request, ctx: RouteContext<"/admin/exportar/ticket/[id]">) {
  const check = await checkStaff(PASSENGER_VIEW);
  if (check.status !== "ok")
    return new Response(check.status === "forbidden" ? "Forbidden" : "Unauthorized", {
      status: check.status === "forbidden" ? 403 : 401,
    });
  const booking = await getBookingDetails({ id: (await ctx.params).id });
  if (!booking) return new Response("Not found", { status: 404 });
  const q = new URL(request.url).searchParams;
  const pdf = await buildTicketPdf(await getTicketBundle(booking), undefined, {
    reference: q.get("ref"),
    seat: parseSeat(q.get("p")),
  });
  if (!pdf) return new Response("Not found", { status: 404 });
  return new Response(Buffer.from(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="binatna-ticket-${booking.reference}.pdf"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
