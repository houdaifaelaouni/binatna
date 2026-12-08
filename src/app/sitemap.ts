import type { MetadataRoute } from 'next'
import { SITE_URL, locales } from '@/i18n/config'
import { getClient } from '@/lib/payload'

export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const payload = await getClient()
  const trips = await payload.find({ collection: 'trips', where: { status: { in: ['published', 'closed'] } }, limit: 500, depth: 0, select: { slug: true, updatedAt: true } })
  const paths = ['', '/trips', '/about', '/gallery', '/faq', '/contact', ...trips.docs.map((t) => `/trips/${t.slug}`)]
  return paths.flatMap((p) =>
    locales.map((l) => ({
      url: `${SITE_URL}/${l}${p}`,
      alternates: { languages: Object.fromEntries(locales.map((x) => [x, `${SITE_URL}/${x}${p}`])) },
      changeFrequency: p.startsWith('/trips/') ? ('daily' as const) : ('weekly' as const),
    })),
  )
}
