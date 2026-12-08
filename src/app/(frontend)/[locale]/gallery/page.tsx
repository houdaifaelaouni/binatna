import React from 'react'
import type { Metadata } from 'next'
import type { Locale } from '@/i18n/config'
import { getDict } from '@/i18n/dict'
import { getClient } from '@/lib/payload'
import { media } from '@/lib/site'
import { pageMeta } from '@/lib/seo'

type P = { params: Promise<{ locale: Locale }> }
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale } = await params
  return pageMeta(locale, '/gallery', getDict(locale).gallery.title)
}

export default async function Gallery({ params }: P) {
  const { locale } = await params
  const d = getDict(locale)
  const payload = await getClient()
  const items = await payload.find({ collection: 'media', where: { showInGallery: { equals: true } }, limit: 200, sort: '-createdAt', locale })
  return (
    <div className="container-x py-12 md:py-16">
      <h1 className="mb-8 text-4xl font-bold md:text-5xl">{d.gallery.title}</h1>
      {items.docs.length === 0 ? (
        <p className="text-mute">{d.gallery.empty}</p>
      ) : (
        <div className="columns-2 gap-3 md:columns-3 lg:columns-4">
          {items.docs.map((m) => {
            if (m.mimeType?.startsWith('video/')) return <video key={m.id} src={m.url!} controls playsInline preload="metadata" className="mb-3 w-full rounded-xl" />
            const img = media(m, 'card')
            return img ? (
              <figure key={m.id} className="mb-3 break-inside-avoid">
                <img src={img.src} alt={img.alt} loading="lazy" className="w-full rounded-xl" />
                {m.caption && <figcaption className="mt-1 text-xs text-mute">{m.caption}</figcaption>}
              </figure>
            ) : null
          })}
        </div>
      )}
    </div>
  )
}
