import { headers } from 'next/headers'
import { getClient } from '@/lib/payload'
import { tripStats } from '@/lib/stats'

export async function GET(req: Request) {
  const payload = await getClient()
  const { user } = await payload.auth({ headers: await headers() })
  if (!user) return new Response('Unauthorized', { status: 401 })
  const id = new URL(req.url).searchParams.get('trip')
  if (!id) return new Response('trip required', { status: 400 })
  const trip = await payload.findByID({ collection: 'trips', id, depth: 0, overrideAccess: true })
  const { docs: _docs, ...s } = await tripStats(payload, id)
  return Response.json({ ...s, capacity: trip.capacity })
}
