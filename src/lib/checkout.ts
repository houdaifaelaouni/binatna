import type { Payload } from 'payload'
import { SITE_URL } from '../i18n/config'
import { makeRedsysOrder } from './ids'
import { buildRedsysForm } from './redsys'

/** Gives a booking a fresh Redsys order number and returns the auto-submit form for the bank page. */
export async function startPayment(payload: Payload, bookingId: number | string, method: 'card' | 'bizum') {
  const order = makeRedsysOrder()
  const b = await payload.update({
    collection: 'bookings',
    id: bookingId,
    data: { redsysOrder: order, paymentMethod: method, status: 'pending_payment' },
    overrideAccess: true,
    context: { skipNotify: true },
  })
  const trip = await payload.findByID({ collection: 'trips', id: typeof b.trip === 'object' ? b.trip.id : b.trip, locale: 'es', depth: 0, overrideAccess: true })
  const locale = b.locale || 'ar'
  const back = `${SITE_URL}/${locale}/booking/${b.reference}?k=${b.accessToken}`
  return buildRedsysForm({
    order,
    amountCents: Math.round(((b.amountTotal ?? 0) - (b.amountPaid ?? 0)) * 100),
    method,
    locale,
    notifyUrl: `${SITE_URL}/api/redsys/notify`,
    okUrl: `${back}&r=ok`,
    koUrl: `${back}&r=ko`,
    description: `Binatna ${b.reference} · ${trip.title}`,
  })
}
