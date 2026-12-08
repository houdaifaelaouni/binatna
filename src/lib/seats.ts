import type { Payload } from 'payload'

const HOLD_MINUTES = 30

/** Seats really taken: confirmed/paid/to-call bookings, plus online payments started in the last 30 min. */
export async function seatsTaken(payload: Payload, tripId: number | string): Promise<number> {
  const since = new Date(Date.now() - HOLD_MINUTES * 60_000).toISOString()
  const res = await payload.find({
    collection: 'bookings',
    where: {
      and: [
        { trip: { equals: tripId } },
        {
          or: [
            { status: { in: ['to_call', 'confirmed', 'paid'] } },
            { and: [{ status: { equals: 'pending_payment' } }, { createdAt: { greater_than: since } }] },
          ],
        },
      ],
    },
    limit: 0,
    pagination: false,
    depth: 0,
    select: { seats: true },
    overrideAccess: true,
  })
  return res.docs.reduce((n, b) => n + (b.seats ?? 0), 0)
}

export async function seatsLeftMap(payload: Payload, trips: { id: number | string; capacity: number }[]) {
  const out: Record<string, number> = {}
  await Promise.all(
    trips.map(async (t) => {
      out[String(t.id)] = Math.max(0, t.capacity - (await seatsTaken(payload, t.id)))
    }),
  )
  return out
}
