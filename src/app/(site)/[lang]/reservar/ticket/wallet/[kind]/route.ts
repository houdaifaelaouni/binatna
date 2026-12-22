import { getBookingDetails } from "@/lib/booking/details";
import { getTicketBundle } from "@/lib/booking/passengers";
import { parseSeat } from "@/lib/tickets/codes";
import { appleWalletPass, googleWalletLink } from "@/lib/wallet/service";

/**
 * "Add to Google Wallet" (redirect to Google's save page) and "Add to Apple
 * Wallet" (the .pkpass download) for one ticket of a paid booking. The
 * unguessable booking id is the key, like the PDF; `ref` picks the cart line
 * and `p` the passenger (their own QR); without `p`, the whole-booking pass.
 */
export async function GET(
  request: Request,
  { params }: RouteContext<"/[lang]/reservar/ticket/wallet/[kind]">,
) {
  const { kind } = await params;
  const url = new URL(request.url);
  const id = url.searchParams.get("id") ?? "";
  const ref = url.searchParams.get("ref") ?? "";
  const seat = parseSeat(url.searchParams.get("p"));
  if (kind !== "google" && kind !== "apple") return new Response("Not found", { status: 404 });
  const booking = await getBookingDetails({ id });
  if (!booking || booking.status !== "paid") return new Response("Not found", { status: 404 });
  const bundle = await getTicketBundle(booking);
  const back = new URL(`/reservar/ticket?id=${booking.id}&wallet=no`, url);
  try {
    if (kind === "google") {
      const link = await googleWalletLink(bundle, ref, seat);
      return Response.redirect(link ?? back, 303);
    }
    const pass = await appleWalletPass(bundle, ref, seat);
    if (!pass) return Response.redirect(back, 303);
    return new Response(new Uint8Array(pass.bytes), {
      headers: {
        "Content-Type": "application/vnd.apple.pkpass",
        "Content-Disposition": `attachment; filename="${pass.filename}"`,
        "Cache-Control": "private, no-store",
        "X-Robots-Tag": "noindex",
      },
    });
  } catch (error) {
    console.error(`[wallet] ${kind} pass for ${booking.reference} failed`, error);
    return Response.redirect(back, 303);
  }
}
