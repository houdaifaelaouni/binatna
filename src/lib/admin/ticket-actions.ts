"use server";

import { audit } from "@/lib/auth/audit";
import { assertStaff } from "@/lib/auth/staff";
import { ensureTravellerRows } from "@/lib/booking/passengers";
import { isReference, parseSeat } from "@/lib/tickets/codes";
import { createAdminClient } from "@/lib/supabase/admin";
import { backWith } from "./redirect";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Staff at the bus door: mark passengers of a booking as boarded (one, or
 * all with `all=1`), or undo a mistake with `undo=1`.
 */
export async function setCheckin(form: FormData) {
  const staff = await assertStaff("reservas");
  const ref = String(form.get("ref") ?? "");
  if (!isReference(ref)) backWith("/admin", { error: "Referencia no válida." });
  // Keep the scanned seat (per-passenger QR) highlighted after the action.
  const seat = parseSeat(String(form.get("p") ?? ""));
  const back = `/admin/billetes/${ref}${seat ? `?p=${seat}` : ""}`;
  const undo = form.get("undo") === "1";
  const all = form.get("all") === "1";
  // A seat with no passenger rows yet (nobody named): board it by position.
  const bySeat = parseSeat(String(form.get("seat") ?? ""));
  const travellerId = String(form.get("traveller") ?? "");
  if (!all && !bySeat && !UUID.test(travellerId)) backWith(back, { error: "Pasajero no válido." });

  const db = createAdminClient();
  const { data: booking } = await db
    .from("bookings")
    .select("id, travellers, customer_name")
    .eq("reference", ref)
    .maybeSingle();
  if (!booking) backWith(back, { error: "Reserva no encontrada." });
  // Tickets work before the customer names anyone: board the default seats.
  if ((all || bySeat) && !undo)
    await ensureTravellerRows({
      id: booking.id,
      travellers: booking.travellers,
      customerName: booking.customer_name,
    });
  let q = db
    .from("booking_travellers")
    .update(
      undo
        ? { checked_in_at: null, checked_in_by: null }
        : { checked_in_at: new Date().toISOString(), checked_in_by: staff.id },
    )
    .eq("booking_id", booking.id);
  q = all
    ? q.is("checked_in_at", null)
    : bySeat
      ? q.eq("position", bySeat - 1)
      : q.eq("id", travellerId);
  const { error } = await q;
  if (error) backWith(back, { error: "No se pudo actualizar el embarque." });
  await audit(staff.id, undo ? "ticket.checkin_undo" : "ticket.checkin", "bookings", booking.id, {
    all,
    ...(bySeat ? { seat: bySeat } : {}),
  });
  backWith(back, { ok: undo ? "checkin_deshecho" : "embarcado" });
}
