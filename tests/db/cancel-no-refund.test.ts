// A paid booking can be cancelled while keeping the money: the ticket stops
// working and the seat is freed (not put on sale), but the payment is not touched.
import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it, vi } from "vitest";
import { connectLocalSupabase, waitForSupabaseApi } from "./local-env";

connectLocalSupabase();
await waitForSupabaseApi();
process.env.RESEND_API_KEY = "";
const { createAdminClient } = await import("@/lib/supabase/admin");
const { createPendingBooking } = await import("@/lib/booking/create");
const { cancelPaidBooking } = await import("@/lib/payments/service");
const { boardBooking, getDepartureBoard } = await import("@/lib/tickets/boarding");

const db = createAdminClient();
const slug = `keep-money-${randomUUID().slice(0, 8)}`;

afterAll(async () => {
  const { data: tour } = await db
    .from("tours")
    .select("id, tour_departures(id)")
    .eq("slug", slug)
    .single();
  const depIds = tour?.tour_departures.map((d) => d.id) ?? [];
  const { data: bookings } = await db.from("bookings").select("id").in("departure_id", depIds);
  const ids = (bookings ?? []).map((b) => b.id);
  await db.from("payments").delete().in("booking_id", ids);
  await db.from("bookings").delete().in("id", ids);
  await db.from("tours").delete().eq("slug", slug);
});

describe("cancel a paid booking without refund", () => {
  it("invalidates the ticket, frees the seat and keeps the payment", async () => {
    const { data: tour } = await db
      .from("tours")
      .insert({ slug, title: "Keep money", status: "published" })
      .select("id")
      .single();
    const { data: dep } = await db
      .from("tour_departures")
      .insert({
        tour_id: tour!.id,
        starts_at: new Date(Date.now() + 5 * 864e5).toISOString(),
        capacity: 1,
        price_cents: 3600,
      })
      .select("id")
      .single();
    const created = await createPendingBooking({
      departureId: dep!.id,
      travellers: 1,
      name: "Prueba Uno",
      email: "prueba@example.com",
      phone: "",
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    // A pending booking is not cancelled this way.
    expect((await cancelPaidBooking(created.bookingId)).ok).toBe(false);

    await db.rpc("confirm_hold", { p_hold_id: created.holdId, p_booking_id: created.bookingId });
    await db.from("payments").insert({
      booking_id: created.bookingId,
      provider: "redsys",
      provider_ref: `T${randomUUID().slice(0, 11)}`,
      amount_cents: 2600,
      status: "succeeded",
    });
    await db.from("bookings").update({ status: "paid" }).eq("id", created.bookingId);
    expect((await getDepartureBoard(dep!.id))!.totals.tickets).toBe(1);

    const fetchSpy = vi.spyOn(globalThis, "fetch");
    expect(await cancelPaidBooking(created.bookingId)).toEqual({ ok: true });
    expect(fetchSpy.mock.calls.some(([u]) => /redsys|resend/.test(String(u)))).toBe(false);
    fetchSpy.mockRestore();

    const { data: b } = await db
      .from("bookings")
      .select("status, payments(status)")
      .eq("id", created.bookingId)
      .single();
    expect(b).toEqual({ status: "cancelled", payments: [{ status: "succeeded" }] });
    const { data: d } = await db
      .from("tour_departures")
      .select("seats_taken, status")
      .eq("id", dep!.id)
      .single();
    // It was full, so the freed seat is not offered online.
    expect(d).toEqual({ seats_taken: 0, status: "sold_out" });

    // The driver's scan is refused and the name is off the list.
    expect((await boardBooking(dep!.id, created.reference, { seat: 1 })).status).toBe("not_paid");
    expect((await getDepartureBoard(dep!.id))!.bookings).toEqual([]);

    // A second click changes nothing.
    expect((await cancelPaidBooking(created.bookingId)).ok).toBe(false);
  });
});
