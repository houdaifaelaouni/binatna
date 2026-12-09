import { NextResponse } from "next/server";
import { appSecret } from "@/lib/email/config";
import { sendBookingEmail } from "@/lib/email/booking-emails";
import { getSiteSettings } from "@/lib/settings";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Daily run (pg_cron job "resenas-daily", see migration 20261130000100): the day after
 * a trip, emails each paid booking the Google review link from Ajustes. booking_emails
 * keeps it to one email per booking. Needs `Authorization: Bearer <CRON_SECRET>`.
 */
export async function GET(req: Request) {
  const secret = await appSecret("CRON_SECRET");
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`)
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { reviewUrl } = await getSiteSettings();
  if (!reviewUrl) return NextResponse.json({ sent: 0, reason: "review_url missing in Ajustes" });

  // Trips that started 12 to 48 hours ago: yesterday's, plus a margin if a run is missed.
  const now = Date.now();
  const db = createAdminClient();
  const { data: departures, error } = await db
    .from("tour_departures")
    .select("id")
    .neq("status", "cancelled")
    .gte("starts_at", new Date(now - 48 * 3600_000).toISOString())
    .lte("starts_at", new Date(now - 12 * 3600_000).toISOString());
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!departures?.length) return NextResponse.json({ sent: 0, departures: 0 });

  const { data: bookings } = await db
    .from("bookings")
    .select("id")
    .eq("status", "paid")
    .in(
      "departure_id",
      departures.map((d) => d.id),
    );

  const results: Record<string, number> = {};
  for (const b of bookings ?? []) {
    const r = await sendBookingEmail(b.id, "review_request", { reviewUrl });
    results[r] = (results[r] ?? 0) + 1;
  }
  return NextResponse.json({ departures: departures.length, ...results });
}
