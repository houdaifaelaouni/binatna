import { capturePaypalReturn } from "@/lib/payments/service";
import { isLocale, localizePath } from "@/lib/i18n/config";
import { siteUrl } from "@/lib/seo/site-url";

/**
 * The customer comes back from PayPal after approving (?token=<PayPal order>).
 * We capture the money with our own call to PayPal and send them to the
 * confirmation page, or back to the pay page when it did not go through.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const bookingId = url.searchParams.get("id") ?? "";
  const rawLocale = url.searchParams.get("lang") ?? "";
  const locale = isLocale(rawLocale) ? rawLocale : "es";
  const outcome = await capturePaypalReturn(url.searchParams.get("token") ?? "");

  const ok = outcome === "paid" || outcome === "duplicate" || outcome === "already_paid";
  const target = new URL(
    localizePath(ok ? "/reservar/confirmada" : "/reservar/pendiente", locale),
    siteUrl(),
  );
  target.searchParams.set("id", bookingId);
  if (!ok) target.searchParams.set("pago", outcome === "no_seats" ? "no_seats" : "error");
  return Response.redirect(target, 303);
}
