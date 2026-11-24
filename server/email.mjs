// Transactional email through Resend's HTTP API (no SDK needed):
// https://resend.com/docs/api-reference/emails/send-email
// The API key is server-only: it must never be exposed through a VITE_ variable.

import { ticketPdf } from "./ticket-pdf.mjs";

const ENDPOINT = "https://api.resend.com/emails";
const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

/** "2026-11-28" -> "28 de noviembre de 2026". Built from parts so it never shifts a day. */
export function spanishDate(iso) {
  const [y, m, d] = String(iso || "").split("-").map(Number);
  return y && m && d ? `${d} de ${MONTHS[m - 1]} de ${y}` : "";
}

export function createMailer(env = process.env, fetchImpl = globalThis.fetch) {
  const apiKey = env.RESEND_API_KEY || "";
  const from = env.EMAIL_FROM || "Binatna <onboarding@resend.dev>";
  const replyTo = env.EMAIL_REPLY_TO || "";
  return {
    configured: Boolean(apiKey),
    from,
    async send({ to, subject, html, text, attachments }) {
      const res = await fetchImpl(ENDPOINT, {
        method: "POST",
        headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
        body: JSON.stringify({
          from,
          to: [to],
          subject,
          html,
          text,
          ...(replyTo ? { reply_to: replyTo } : {}),
          ...(attachments?.length ? { attachments } : {}),
        }),
        // The claim and webhook routes await this inside a 10s function, so fail fast instead of hanging.
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) throw new Error(`resend ${res.status}: ${(await res.text()).slice(0, 300)}`);
      return (await res.json().catch(() => ({}))).id ?? null;
    },
  };
}

const ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ESCAPES[c]);

/** The customer's boarding passes, as a subject + HTML and plain-text body. */
export function ticketEmail({ request, trip, passes, origin = "" }) {
  const base = String(origin).replace(/\/+$/, "");
  const title = trip?.title ?? request.trip_id;
  const when = trip ? `${spanishDate(trip.date)}, salida a las ${trip.departTime}` : "";
  const where = trip?.meetingPoint ? ` · ${trip.meetingPoint}` : "";
  const first = String(request.name ?? "").split(" ")[0] || "viajero";
  const many = passes.length === 1 ? "tu billete" : `tus ${passes.length} billetes`;
  const link = (code) => `${base}/pass/${encodeURIComponent(code)}`;
  const subject = `Tus billetes · ${title}`;

  const rows = passes.map((p) => `
        <tr>
          <td style="padding:12px 0;border-top:1px solid #e4dfd2">
            <div style="font-size:15px;font-weight:600">${esc(p.passenger)}</div>
            <div style="margin-top:2px;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:13px;letter-spacing:.08em;color:#4b524c">
              ${esc(p.code)} · plaza ${esc(p.seat)} de ${esc(request.places)}
            </div>
          </td>
          <td align="right" style="padding:12px 0;border-top:1px solid #e4dfd2">
            <a href="${esc(link(p.code))}" style="display:inline-block;padding:9px 14px;border-radius:6px;background:#1e4a3e;color:#f3f0e7;font-size:13px;font-weight:600;text-decoration:none">Abrir billete</a>
          </td>
        </tr>`).join("");

  const html = `<!doctype html>
<html lang="es">
  <body style="margin:0;padding:24px 12px;background:#f3f0e7;font-family:Helvetica,Arial,sans-serif;color:#1b211c">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden">
      <div style="background:#1e4a3e;padding:22px 24px;color:#f3f0e7">
        <p style="margin:0;font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:#e7a33a">Billetes de embarque</p>
        <h1 style="margin:8px 0 0;font-size:22px;line-height:1.25">${esc(title)}</h1>
        ${when ? `<p style="margin:8px 0 0;font-size:13px;color:#f3f0e7">${esc(when)}${esc(where)}</p>` : ""}
      </div>
      <div style="padding:22px 24px">
        <p style="margin:0 0 10px;font-size:15px">Hola ${esc(first)},</p>
        <p style="margin:0 0 18px;font-size:14px;line-height:1.5;color:#4b524c">
          Aquí tienes ${esc(many)}. Abre el billete para ver el código QR y enséñaselo al conductor al subir.
        </p>
        <table role="presentation" width="100%" style="border-collapse:collapse">${rows}
        </table>
        <p style="margin:18px 0 0;font-size:13px;color:#4b524c">
          Reserva <strong style="font-family:ui-monospace,Menlo,Consolas,monospace">${esc(request.id)}</strong>
          ${request.paid_cents ? ` · pagado ${(request.paid_cents / 100).toFixed(2).replace(".", ",")} €` : ""}
        </p>
        <p style="margin:16px 0 0;font-size:13px;line-height:1.5;color:#4b524c">
          ¿Algún problema? Escríbenos por WhatsApp al <a href="https://wa.me/34664219269" style="color:#1e4a3e">+34 664 21 92 69</a>.
        </p>
      </div>
      <div style="padding:14px 24px;background:#f3f0e7;font-size:11px;color:#4b524c">
        Binatna · Excursiones desde Barcelona · Pagos gestionados por Stripe
      </div>
    </div>
  </body>
</html>`;

  const text = [
    `Hola ${first},`,
    ``,
    `Aquí tienes ${many} para ${title}${when ? ` (${when}${where})` : ""}.`,
    ``,
    ...passes.flatMap((p) => [`${p.passenger} · plaza ${p.seat} de ${request.places}`, p.code, link(p.code), ``]),
    `Reserva: ${request.id}`,
    `Llevas el billete en PDF adjunto, listo para enseñar en el móvil o imprimir.`,
    `¿Algún problema? WhatsApp +34 664 21 92 69.`,
  ].join("\n");

  // One Binatna-branded PDF boarding pass per place, attached to the same email.
  const pdf = ticketPdf({ request, trip, passes, origin: base });
  const attachments = pdf?.length
    ? [{ filename: `binatna-billete-${request.id}.pdf`, content: Buffer.from(pdf).toString("base64"), content_type: "application/pdf" }]
    : [];

  return { subject, html, text, attachments };
}
