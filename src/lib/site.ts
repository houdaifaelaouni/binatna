import 'server-only'
import { cache } from 'react'
import type { Media, Trip } from '../payload-types'
import type { Locale } from '../i18n/config'
import { getClient } from './payload'
import { seatsLeftMap } from './seats'

export const getSettings = cache(async (locale: Locale) => {
  const payload = await getClient()
  return payload.findGlobal({ slug: 'settings', locale, depth: 1 })
})

export type TripWithSeats = Trip & { seatsLeft: number }

export const getTrips = cache(async (locale: Locale, opts: { upcomingOnly?: boolean; featured?: boolean } = {}) => {
  const payload = await getClient()
  const since = new Date(Date.now() - 12 * 3600_000).toISOString()
  const res = await payload.find({
    collection: 'trips',
    locale,
    depth: 1,
    limit: 100,
    sort: 'startDate',
    where: {
      and: [
        { status: { in: ['published', 'closed'] } },
        ...(opts.upcomingOnly !== false ? [{ startDate: { greater_than_equal: since } }] : []),
        ...(opts.featured ? [{ featured: { equals: true } }] : []),
      ],
    },
  })
  const left = await seatsLeftMap(payload, res.docs)
  return res.docs.map((t) => ({ ...t, seatsLeft: left[String(t.id)] ?? 0 })) as TripWithSeats[]
})

export const getTrip = cache(async (locale: Locale, slug: string) => {
  const payload = await getClient()
  const res = await payload.find({ collection: 'trips', locale, depth: 2, limit: 1, where: { and: [{ slug: { equals: slug } }, { status: { in: ['published', 'closed'] } }] } })
  const t = res.docs[0]
  if (!t) return null
  const left = await seatsLeftMap(payload, [t])
  return { ...t, seatsLeft: left[String(t.id)] ?? 0 } as TripWithSeats
})

export function media(m: unknown, size?: 'thumb' | 'card' | 'hero'): { src: string; alt: string; w?: number; h?: number } | null {
  if (!m || typeof m !== 'object') return null
  const d = m as Media
  const s = size && d.sizes?.[size]?.url ? d.sizes[size] : null
  const src = s?.url || d.url
  if (!src) return null
  return { src, alt: d.alt || '', w: s?.width ?? d.width ?? undefined, h: s?.height ?? d.height ?? undefined }
}

export const isBookable = (t: TripWithSeats) => t.status === 'published' && t.seatsLeft > 0
