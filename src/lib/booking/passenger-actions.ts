"use server";

import { ownerEmail } from "@/lib/email/config";
import { redirect } from "next/navigation";
import { isLocale, localizePath } from "@/lib/i18n/config";
import { sendBookingEmail, ticketAttachment, ticketMessage } from "@/lib/email/booking-emails";
import { sendEmail } from "@/lib/email/send";
import { allowSubmission } from "@/lib/forms/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";
import { getBookingDetails } from "./details";
import { getTicketBundle } from "./passengers";
import { hasNameAndSurname } from "./schema";

export type PassengerFormState = {
  status: "idle" | "error";
  message?: string;
  /** Field name → error message (Spanish source text, translated by the form). */
  errors?: Record<string, string>;
  values?: Record<string, string>;
};

const clean = (v: FormDataEntryValue | null) =>
  String(v ?? "")
    .replace(/\s+/g, " ")
    .trim();

/**
 * Saves the passengers of a paid booking (every line of a cart), marks the
 * booking complete and emails the ticket. Editing later resends the ticket.
 */
export async function savePassengers(
  _prev: PassengerFormState,
  form: FormData,
): Promise<PassengerFormState> {
  const rawLocale = String(form.get("locale") ?? "");
  const locale = isLocale(rawLocale) ? rawLocale : "es";
  const booking = await getBookingDetails({ id: String(form.get("bookingId") ?? "") });
  if (!booking || booking.status !== "paid") {
    return { status: "error", message: "No encontramos esta reserva." };
  }
  const bundle = await getTicketBundle(booking);

  const errors: Record<string, string> = {};
  const values: Record<string, string> = {};
  const rows: {
    booking_id: string;
    name: string;
    document_id: string | null;
    position: number;
    checked_in_at?: string | null;
    checked_in_by?: string | null;
    phone?: string | null;
  }[] = [];
  for (const line of bundle.lines) {
    for (let i = 0; i < line.travellers; i++) {
      const nameKey = `name:${line.bookingId}:${i}`;
      const docKey = `doc:${line.bookingId}:${i}`;
      const name = clean(form.get(nameKey)).slice(0, 120);
      const doc = clean(form.get(docKey)).slice(0, 40);
      values[nameKey] = name;
      values[docKey] = doc;
      if (!hasNameAndSurname(name)) errors[nameKey] = "Escribe el nombre y apellidos.";
      rows.push({ booking_id: line.bookingId, name, document_id: doc || null, position: i });
    }
  }
  if (Object.keys(errors).length) {
    return { status: "error", message: "Revisa los campos marcados.", errors, values };
  }

  const db = createAdminClient();
  const ids = bundle.lines.map((l) => l.bookingId);
  // Each seat keeps its boarding status when the names are edited: a
  // passenger's QR is seat N, so the check-in belongs to the seat.
  const { data: before } = await db
    .from("booking_travellers")
    .select("booking_id, position, checked_in_at, checked_in_by, phone")
    .in("booking_id", ids);
  const kept = new Map((before ?? []).map((r) => [`${r.booking_id}:${r.position}`, r] as const));
  for (const row of rows) {
    const was = kept.get(`${row.booking_id}:${row.position}`);
    if (!was) continue;
    // The phone typed at checkout stays with its seat too.
    if (was.phone) Object.assign(row, { phone: was.phone });
    if (was.checked_in_at)
      Object.assign(row, { checked_in_at: was.checked_in_at, checked_in_by: was.checked_in_by });
  }
  const del = await db.from("booking_travellers").delete().in("booking_id", ids);
  if (del.error) return { status: "error", message: "No hemos podido guardar los datos.", values };
  const ins = await db.from("booking_travellers").insert(rows);
  if (ins.error) return { status: "error", message: "No hemos podido guardar los datos.", values };
  await db
    .from("bookings")
    .update({ passengers_completed_at: new Date().toISOString() })
    .in("id", ids);

  // Every save sends the current ticket; a failed send still shows the ticket.
  await sendBookingEmail(booking.id, "ticket", { force: true }).catch((error) =>
    console.error(`[email] ticket for ${booking.reference} failed`, error),
  );
  redirect(localizePath(`/reservar/ticket?id=${booking.id}&enviado=1`, locale));
}

export type SendTicketState = { status: "idle" | "sent" | "error"; message?: string };

/** "Send my ticket to another email": the same ticket email, with the PDF attached. */
export async function sendTicketTo(
  _prev: SendTicketState,
  form: FormData,
): Promise<SendTicketState> {
  const email = clean(form.get("email")).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 200) {
    return { status: "error", message: "Escribe un email válido." };
  }
  const booking = await getBookingDetails({ id: String(form.get("bookingId") ?? "") });
  if (!booking || booking.status !== "paid") {
    return { status: "error", message: "No encontramos esta reserva." };
  }
  if (!(await allowSubmission("ticket"))) {
    return { status: "error", message: "Demasiados envíos. Inténtalo más tarde." };
  }
  try {
    await sendEmail({
      to: email,
      ...(await ticketMessage(booking)),
      attachments: await ticketAttachment(booking),
      idempotencyKey: `${booking.id}:ticket-to:${email}:${Date.now()}`,
      replyTo: await ownerEmail(),
    });
  } catch (error) {
    console.error(`[email] ticket copy for ${booking.reference} failed`, error);
    return { status: "error", message: "No hemos podido enviar el email." };
  }
  return { status: "sent" };
}
