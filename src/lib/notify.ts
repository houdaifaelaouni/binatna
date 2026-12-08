import type { Payload } from 'payload'
import { SITE_URL, dirOf, type Locale, isLocale } from '../i18n/config'

// Email: Resend (RESEND_API_KEY, EMAIL_FROM e.g. "Binatna <reservas@binatnaa.com>", TEAM_EMAIL for staff copies).
// WhatsApp: WhatsApp Cloud API (WHATSAPP_TOKEN, WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_TEMPLATE).
//   The template must be approved in Meta with 3 body variables: {{1}} name, {{2}} trip, {{3}} booking link,
//   and exist in languages ar, es, fr.

type Copy = { subject: (ref: string) => string; hello: (n: string) => string; lines: Record<string, string>; trip: string; date: string; seats: string; pickup: string; total: string; paid: string; remaining: string; view: string; bye: string }

const COPY: Record<Locale, Copy> = {
  ar: {
    subject: (r) => `بيناتنا: الحجز ديالك ${r}`,
    hello: (n) => `السلام ${n}،`,
    lines: {
      paid: 'توصلنا بالخلاص ديالك، والحجز مأكد. 🎉',
      confirmed: 'الحجز ديالك مأكد. باقي الخلاص كيف تفاهمنا.',
      to_call: 'توصلنا بالحجز ديالك والبلايص محجوزين ليك. المسؤولة على التأكيد غادي تتاصل بيك قريب.',
    },
    trip: 'الرحلة', date: 'التاريخ', seats: 'البلايص', pickup: 'نقطة الخروج', total: 'المجموع', paid: 'تخلص', remaining: 'باقي',
    view: 'شوف الحجز ديالك', bye: 'نتلاقاو قريب إن شاء الله — فريق بيناتنا',
  },
  es: {
    subject: (r) => `Binatna: tu reserva ${r}`,
    hello: (n) => `Hola ${n}:`,
    lines: {
      paid: 'Hemos recibido tu pago y tu reserva está confirmada. 🎉',
      confirmed: 'Tu reserva está confirmada. Queda pendiente el pago según lo hablado.',
      to_call: 'Hemos recibido tu reserva y tus plazas están guardadas. Nuestra responsable te llamará pronto.',
    },
    trip: 'Viaje', date: 'Fecha', seats: 'Plazas', pickup: 'Punto de salida', total: 'Total', paid: 'Pagado', remaining: 'Pendiente',
    view: 'Ver mi reserva', bye: '¡Hasta pronto! — El equipo de Binatna',
  },
  fr: {
    subject: (r) => `Binatna : votre réservation ${r}`,
    hello: (n) => `Bonjour ${n},`,
    lines: {
      paid: 'Nous avons bien reçu votre paiement, votre réservation est confirmée. 🎉',
      confirmed: 'Votre réservation est confirmée. Le paiement reste à régler comme convenu.',
      to_call: 'Nous avons bien reçu votre réservation, vos places sont gardées. Notre responsable vous appellera bientôt.',
    },
    trip: 'Voyage', date: 'Date', seats: 'Places', pickup: 'Point de départ', total: 'Total', paid: 'Payé', remaining: 'Reste',
    view: 'Voir ma réservation', bye: "À bientôt ! — L'équipe Binatna",
  },
}

const esc = (s: unknown) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)

export async function sendEmail(to: string, subject: string, html: string) {
  const key = process.env.RESEND_API_KEY
  if (!key || !to) return false
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.EMAIL_FROM || 'Binatna <reservas@binatnaa.com>', to: [to], subject, html }),
  })
  return res.ok
}

async function sendWhatsApp(phone: string, locale: Locale, vars: string[]) {
  const token = process.env.WHATSAPP_TOKEN
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID
  const template = process.env.WHATSAPP_TEMPLATE
  if (!token || !phoneId || !template) return false
  const to = phone.replace(/[^\d]/g, '').replace(/^00/, '')
  const res = await fetch(`https://graph.facebook.com/v21.0/${phoneId}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      to,
      type: 'template',
      template: { name: template, language: { code: locale }, components: [{ type: 'body', parameters: vars.map((text) => ({ type: 'text', text })) }] },
    }),
  })
  return res.ok
}

export async function notifyBooking(payload: Payload, bookingId: number | string) {
  const b = await payload.findByID({ collection: 'bookings', id: bookingId, depth: 1, overrideAccess: true })
  const locale: Locale = isLocale(b.locale ?? undefined) ? (b.locale as Locale) : 'ar'
  const trip = typeof b.trip === 'object' ? b.trip : await payload.findByID({ collection: 'trips', id: b.trip, locale, overrideAccess: true })
  const tripL = await payload.findByID({ collection: 'trips', id: trip.id, locale, depth: 0, overrideAccess: true })
  const point = b.departurePoint && typeof b.departurePoint === 'object'
    ? await payload.findByID({ collection: 'departure-points', id: b.departurePoint.id, locale, overrideAccess: true })
    : null
  const c = COPY[locale]
  const link = `${SITE_URL}/${locale}/booking/${b.reference}?k=${b.accessToken}`
  const date = new Date(tripL.startDate).toLocaleDateString(locale === 'ar' ? 'ar-MA' : locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Madrid' })
  const rows: [string, string][] = [
    [c.trip, tripL.title],
    [c.date, date],
    [c.seats, String(b.seats)],
    ...(point ? ([[c.pickup, point.name]] as [string, string][]) : []),
    [c.total, `${b.amountTotal ?? 0} €`],
    [c.paid, `${b.amountPaid ?? 0} €`],
  ]
  const remaining = (b.amountTotal ?? 0) - (b.amountPaid ?? 0)
  if (remaining > 0) rows.push([c.remaining, `${remaining} €`])
  const html = `<!doctype html><html dir="${dirOf(locale)}" lang="${locale}"><body style="margin:0;background:#FAFAF7;font-family:Arial,Helvetica,sans-serif;color:#111">
<div style="max-width:560px;margin:0 auto;padding:32px 24px">
<p style="font-size:22px;font-weight:700;letter-spacing:.08em;margin:0 0 24px">BINATNA</p>
<p>${esc(c.hello(b.contactName || ''))}</p>
<p>${esc(c.lines[b.status] || c.lines.to_call)}</p>
<p style="font-size:13px;color:#555">${esc(b.reference)}</p>
<table style="width:100%;border-collapse:collapse;margin:16px 0">${rows
    .map(([k, v]) => `<tr><td style="padding:8px 0;border-bottom:1px solid #e5e5e0;color:#555">${esc(k)}</td><td style="padding:8px 0;border-bottom:1px solid #e5e5e0;font-weight:600">${esc(v)}</td></tr>`)
    .join('')}</table>
<p><a href="${link}" style="display:inline-block;background:#1F4D3A;color:#fff;padding:12px 20px;border-radius:999px;text-decoration:none">${esc(c.view)}</a></p>
<p style="margin-top:32px">${esc(c.bye)}</p>
<p style="font-size:12px;color:#888">Viaja tranquilo, vive intensamente</p>
</div></body></html>`

  await Promise.allSettled([
    b.contactEmail ? sendEmail(b.contactEmail, c.subject(b.reference!), html) : Promise.resolve(false),
    b.contactPhone ? sendWhatsApp(b.contactPhone, locale, [b.contactName || '', tripL.title, link]) : Promise.resolve(false),
    process.env.TEAM_EMAIL
      ? sendEmail(process.env.TEAM_EMAIL, `[${b.status}] ${b.reference} · ${tripL.title} · ${b.seats}p · ${b.contactName} ${b.contactPhone}`, html)
      : Promise.resolve(false),
  ])
}
