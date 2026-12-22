import { ownerEmail } from "@/lib/email/config";
import "server-only";
import { getBookingDetails, type BookingDetails } from "@/lib/booking/details";
import { shownPassengers } from "@/lib/tickets/display";
import { siteUrl } from "@/lib/seo/site-url";
import { createAdminClient } from "@/lib/supabase/admin";
import { getTicketBundle } from "@/lib/booking/passengers";
import { buildPassengerPdfs } from "@/lib/tickets/pdf";
import { walletAvailability } from "@/lib/wallet/config";
import { sendEmail, type OutgoingEmail } from "./send";
import {
  cancellationEmail,
  confirmationEmail,
  ownerAlertEmail,
  ticketEmail,
  paymentFailedEmail,
  paymentRequestEmail,
  reviewRequestEmail,
  type EmailContent,
  type EmailKind,
  type EmailWallet,
  type TicketEmailLine,
} from "./templates";

export const ticketUrls = (id: string) => ({
  ticket: `${siteUrl()}/reservar/ticket?id=${id}`,
  pdf: `${siteUrl()}/reservar/ticket/pdf?id=${id}`,
});

/** Wallet buttons for a booking's emails (only the wallets whose keys exist). */
async function emailWallet(bookingId: string): Promise<EmailWallet> {
  const on = await walletAvailability().catch(() => ({ google: false, apple: false }));
  return {
    ...on,
    href: (kind, reference, seat) =>
      `${siteUrl()}/reservar/ticket/wallet/${kind}?id=${bookingId}&ref=${encodeURIComponent(reference)}${seat ? `&p=${seat}` : ""}`,
  };
}

/** Link to one passenger's own ticket PDF (cart lines carry their reference). */
export const passengerPdfUrl = (id: string, reference: string, seat: number) =>
  `${ticketUrls(id).pdf}&ref=${encodeURIComponent(reference)}&p=${seat}`;

/**
 * The e-ticket PDFs of a booking, ready to attach: one PDF per passenger
 * (every trip of its cart), each with that passenger's own QR.
 */
export async function ticketAttachment(
  booking: BookingDetails,
): Promise<NonNullable<OutgoingEmail["attachments"]>> {
  const [bundle, wallet] = await Promise.all([
    getTicketBundle(booking),
    walletAvailability().catch(() => ({ google: false, apple: false })),
  ]);
  const pdfs = await buildPassengerPdfs(bundle, wallet);
  return pdfs.map((p) => ({
    filename:
      p.of > 1
        ? `binatna-ticket-${p.reference}-${p.seat}de${p.of}.pdf`
        : `binatna-ticket-${p.reference}.pdf`,
    content: p.pdf,
    contentType: "application/pdf",
  }));
}

/** The ticket cards of a booking for the emails, passengers as they stand. */
async function emailTicketLines(booking: BookingDetails): Promise<TicketEmailLine[]> {
  const bundle = await getTicketBundle(booking);
  return bundle.lines.map((l) => ({
    ...l,
    coverUrl: l.coverUrl?.startsWith("/") ? `${siteUrl()}${l.coverUrl}` : l.coverUrl,
    passengers: shownPassengers(l, booking.customerName),
    pdfHref: (seat: number) => passengerPdfUrl(booking.id, l.reference, seat),
  }));
}

/** The "here is your ticket" email, with the passengers as they stand. */
export async function ticketMessage(booking: BookingDetails): Promise<EmailContent> {
  const [lines, wallet] = await Promise.all([emailTicketLines(booking), emailWallet(booking.id)]);
  return ticketEmail(booking, lines, ticketUrls(booking.id), wallet);
}

export type SendResult = "sent" | "skipped" | "failed" | "no_recipient";

type Options = {
  force?: boolean;
  note?: string;
  refunded?: boolean;
  scope?: "departure" | "booking";
  /** Google review link, required for "review_request". */
  reviewUrl?: string;
};

/**
 * Idempotent transactional email: one row per (booking, kind) in
 * booking_emails. A second call is skipped unless the first failed, or
 * `force` is set (the "resend confirmation" action).
 */
export async function sendBookingEmail(
  bookingId: string,
  kind: EmailKind,
  options: Options = {},
): Promise<SendResult> {
  const booking = await getBookingDetails({ id: bookingId });
  if (!booking) throw new Error(`Booking ${bookingId} not found`);

  const to = kind === "owner_alert" ? await ownerEmail() : booking.email;
  if (!to) return "no_recipient";

  const db = createAdminClient();
  const claimed = await claim(db, bookingId, kind, options.force ?? false);
  if (!claimed) return "skipped";

  const base = siteUrl();
  let content: EmailContent;
  let attachments: OutgoingEmail["attachments"];
  switch (kind) {
    case "confirmation":
      // The ticket goes out with the payment confirmation, no extra step needed.
      content = confirmationEmail(
        booking,
        {
          booking: `${base}/reservar/confirmada?id=${booking.id}`,
          calendar: `${base}/reservar/confirmada/calendario?id=${booking.id}`,
          passengers: `${base}/reservar/ticket?id=${booking.id}&editar=1`,
          ticketPdf: ticketUrls(booking.id).pdf,
        },
        // The e-ticket card in the email body; without it, the plain facts.
        await Promise.all([emailTicketLines(booking), emailWallet(booking.id)])
          .then(([lines, wallet]) => ({ lines, wallet }))
          .catch((error) => {
            console.error(`[email] ticket card for ${booking.reference} failed`, error);
            return undefined;
          }),
      );
      attachments = await ticketAttachment(booking).catch((error) => {
        console.error(`[email] ticket PDF for ${booking.reference} failed`, error);
        return undefined;
      });
      break;
    case "ticket":
      content = await ticketMessage(booking);
      attachments = await ticketAttachment(booking);
      break;
    case "owner_alert":
      content = ownerAlertEmail(booking, options.note);
      break;
    case "payment_failed":
      content = paymentFailedEmail(booking, `${base}/reservar/pendiente?id=${booking.id}`);
      break;
    case "payment_request":
      content = paymentRequestEmail(booking, `${base}/reservar/pendiente?id=${booking.id}`);
      break;
    case "cancellation":
      content = cancellationEmail(booking, options.refunded ?? false, options.scope);
      break;
    case "review_request":
      if (!options.reviewUrl) throw new Error("review_request needs options.reviewUrl");
      content = reviewRequestEmail(booking, options.reviewUrl);
      break;
  }

  try {
    const { id } = await sendEmail({
      to,
      ...content,
      attachments,
      idempotencyKey: `${booking.id}:${kind}:${claimed.attempts}`,
      replyTo: kind === "owner_alert" ? booking.email : await ownerEmail(),
    });
    await db
      .from("booking_emails")
      .update({ status: "sent", provider_id: id, error: null })
      .eq("id", claimed.id);
    return "sent";
  } catch (error) {
    await db
      .from("booking_emails")
      .update({ status: "failed", error: String(error).slice(0, 500) })
      .eq("id", claimed.id);
    console.error(`[email] ${kind} for ${booking.reference} failed`, error);
    return "failed";
  }
}

async function claim(
  db: ReturnType<typeof createAdminClient>,
  bookingId: string,
  kind: EmailKind,
  force: boolean,
): Promise<{ id: string; attempts: number } | null> {
  const inserted = await db
    .from("booking_emails")
    .upsert(
      { booking_id: bookingId, kind },
      { onConflict: "booking_id,kind", ignoreDuplicates: true },
    )
    .select("id, attempts")
    .maybeSingle();
  if (inserted.error) throw new Error(`booking_emails: ${inserted.error.message}`);
  if (inserted.data) return inserted.data;

  // Already exists: retry only a failed send, or when forced.
  const { data: row } = await db
    .from("booking_emails")
    .select("id, attempts, status")
    .eq("booking_id", bookingId)
    .eq("kind", kind)
    .single();
  if (!row || (!force && row.status !== "failed")) return null;
  const { data: updated } = await db
    .from("booking_emails")
    .update({ status: "sending", attempts: row.attempts + 1 })
    .eq("id", row.id)
    .eq("attempts", row.attempts) // lose the race rather than double-send
    .select("id, attempts")
    .maybeSingle();
  return updated ?? null;
}
