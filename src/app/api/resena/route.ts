import { NextResponse } from "next/server";
import { siteUrl } from "@/lib/seo/site-url";
import { getSiteSettings } from "@/lib/settings";

/**
 * Stable address printed on the bus QR poster: sends travellers to the Google review
 * form set in Ajustes, so the poster never needs reprinting if that link changes.
 */
export async function GET() {
  const { reviewUrl } = await getSiteSettings();
  return NextResponse.redirect(reviewUrl ?? `${siteUrl()}/`, {
    status: 302,
    headers: { "X-Robots-Tag": "noindex" },
  });
}
