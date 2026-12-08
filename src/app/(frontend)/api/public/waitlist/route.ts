import { getClient } from '@/lib/payload'

export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as { tripId?: number; name?: string; phone?: string; email?: string; seats?: number; locale?: string; website?: string }
  if (b.website || !b.tripId || !b.name?.trim() || !/^\+?[\d\s().-]{8,20}$/.test(b.phone?.trim() ?? '')) return Response.json({ error: 'generic' }, { status: 400 })
  const payload = await getClient()
  await payload.create({
    collection: 'waitlist',
    data: { trip: b.tripId, name: b.name.trim().slice(0, 120), phone: b.phone!.trim(), email: b.email?.trim() || undefined, seats: Math.min(10, Math.max(1, Number(b.seats) || 1)), locale: b.locale },
    overrideAccess: true,
  })
  return Response.json({ ok: true })
}
