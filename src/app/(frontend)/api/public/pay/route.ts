import { getClient } from '@/lib/payload'
import { startPayment } from '@/lib/checkout'
import { redsysConfigured } from '@/lib/redsys'
import { seatsTaken } from '@/lib/seats'

// Retry / pay the rest of an existing booking. Needs the private link token.
export async function POST(req: Request) {
  const { reference, token, method } = (await req.json().catch(() => ({}))) as { reference?: string; token?: string; method?: 'card' | 'bizum' }
  if (!reference || !token || !redsysConfigured() || (method !== 'card' && method !== 'bizum')) return Response.json({ error: 'generic' }, { status: 400 })
  const payload = await getClient()
  const found = await payload.find({ collection: 'bookings', where: { reference: { equals: reference } }, limit: 1, depth: 0, overrideAccess: true })
  const b = found.docs[0]
  if (!b || b.accessToken !== token || b.status === 'cancelled' || b.status === 'paid') return Response.json({ error: 'generic' }, { status: 400 })
  if (b.status === 'pending_payment') {
    // An expired online attempt released its seats: check they are still free.
    const trip = await payload.findByID({ collection: 'trips', id: b.trip as number, depth: 0, overrideAccess: true })
    const holdAlive = Date.now() - new Date(b.createdAt).getTime() < 30 * 60_000
    if (!holdAlive && (b.seats ?? 1) > trip.capacity - (await seatsTaken(payload, trip.id))) return Response.json({ error: 'full' }, { status: 409 })
  }
  return Response.json({ redsys: await startPayment(payload, b.id, method) })
}
