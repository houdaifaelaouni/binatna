import { getClient } from '@/lib/payload'
import { seatsTaken } from '@/lib/seats'
import { redsysConfigured } from '@/lib/redsys'
import { startPayment } from '@/lib/checkout'
import { isLocale } from '@/i18n/config'

type Body = {
  tripId: number
  travellers: { name: string; phone: string }[]
  email?: string
  pickupId?: number
  method: 'card' | 'bizum' | 'later'
  locale: string
  agree: boolean
  website?: string // honeypot
}

const phoneOk = (p: string) => /^\+?[\d\s().-]{8,20}$/.test(p.trim())
const emailOk = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim())

export async function POST(req: Request) {
  let body: Body
  try {
    body = await req.json()
  } catch {
    return Response.json({ error: 'generic' }, { status: 400 })
  }
  if (body.website) return Response.json({ error: 'generic' }, { status: 400 })
  const payload = await getClient()
  const locale = isLocale(body.locale) ? body.locale : 'ar'
  const trip = await payload.findByID({ collection: 'trips', id: body.tripId, depth: 0, overrideAccess: true }).catch(() => null)
  if (!trip || trip.status !== 'published' || new Date(trip.startDate).getTime() < Date.now() - 12 * 3600_000) {
    return Response.json({ error: 'closed' }, { status: 400 })
  }
  const travellers = (body.travellers ?? []).map((t) => ({ name: String(t.name ?? '').trim().slice(0, 120), phone: String(t.phone ?? '').trim().slice(0, 30) }))
  const max = trip.maxPerBooking ?? 10
  if (!travellers.length || travellers.length > max || travellers.some((t) => t.name.length < 2 || !phoneOk(t.phone))) {
    return Response.json({ error: 'generic' }, { status: 400 })
  }
  if (!body.agree) return Response.json({ error: 'agree' }, { status: 400 })
  const email = body.email?.trim() || undefined
  if (email && !emailOk(email)) return Response.json({ error: 'email' }, { status: 400 })

  const settings = await payload.findGlobal({ slug: 'settings', depth: 0 })
  const online = body.method === 'card' || body.method === 'bizum'
  const allowed =
    (body.method === 'later' && settings.payLaterEnabled !== false) ||
    (body.method === 'card' && redsysConfigured() && settings.cardEnabled !== false) ||
    (body.method === 'bizum' && redsysConfigured() && settings.bizumEnabled === true)
  if (!allowed) return Response.json({ error: 'generic' }, { status: 400 })

  const pickups = (trip.pickups ?? []).map((p) => (typeof p.point === 'object' ? p.point.id : p.point))
  const pickupId = pickups.includes(Number(body.pickupId)) ? Number(body.pickupId) : pickups[0]

  const left = trip.capacity - (await seatsTaken(payload, trip.id))
  if (travellers.length > left) return Response.json({ error: 'full', left }, { status: 409 })

  const booking = await payload.create({
    collection: 'bookings',
    data: {
      trip: trip.id,
      travellers,
      contactEmail: email,
      departurePoint: pickupId,
      paymentMethod: body.method,
      status: online ? 'pending_payment' : 'to_call',
      locale,
      amountPaid: 0,
    },
    overrideAccess: true,
  })

  if (online) {
    const form = await startPayment(payload, booking.id, body.method as 'card' | 'bizum')
    return Response.json({ reference: booking.reference, token: booking.accessToken, redsys: form })
  }
  return Response.json({ reference: booking.reference, token: booking.accessToken })
}
