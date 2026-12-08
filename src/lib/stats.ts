import type { Payload } from 'payload'

export async function tripStats(payload: Payload, tripId: number | string) {
  const res = await payload.find({
    collection: 'bookings',
    where: { trip: { equals: tripId } },
    limit: 0,
    pagination: false,
    depth: 0,
    overrideAccess: true,
  })
  const s = { bookings: 0, seats: 0, seatsPaid: 0, seatsToCall: 0, expected: 0, paid: 0, remaining: 0, waitlist: 0 }
  for (const b of res.docs) {
    if (b.status === 'cancelled') continue
    if (b.status === 'pending_payment') continue // unfinished online payment
    s.bookings++
    s.seats += b.seats ?? 0
    if (b.status === 'paid') s.seatsPaid += b.seats ?? 0
    if (b.status === 'to_call') s.seatsToCall += b.seats ?? 0
    s.expected += b.amountTotal ?? 0
    s.paid += b.amountPaid ?? 0
  }
  s.remaining = s.expected - s.paid
  const wl = await payload.count({ collection: 'waitlist', where: { trip: { equals: tripId } }, overrideAccess: true })
  s.waitlist = wl.totalDocs
  return { ...s, docs: res.docs }
}
