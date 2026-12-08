import Link from 'next/link'
import React from 'react'
import type { Metadata } from 'next'
import type { Locale } from '@/i18n/config'
import { getDict } from '@/i18n/dict'
import { getClient } from '@/lib/payload'
import { getSettings, getTrips, media } from '@/lib/site'
import { alternates } from '@/lib/seo'
import { TripCard } from '@/components/site/TripCard'
import { WhatsAppIcon } from '@/components/site/WhatsAppFab'
import { waLink } from '@/lib/format'

type P = { params: Promise<{ locale: Locale }> }

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale } = await params
  return { alternates: alternates(locale, '') }
}

export default async function Home({ params }: P) {
  const { locale } = await params
  const d = getDict(locale)
  const payload = await getClient()
  const [settings, trips, gallery, reviews] = await Promise.all([
    getSettings(locale),
    getTrips(locale),
    payload.find({ collection: 'media', where: { showInGallery: { equals: true } }, limit: 8, sort: '-createdAt', locale }),
    payload.find({ collection: 'testimonials', limit: 6, locale }),
  ])
  const featured = trips.filter((t) => t.featured).slice(0, 6)
  const shown = featured.length ? featured : trips.slice(0, 6)
  const video = media(settings.heroVideo)
  const poster = media(settings.heroImage, 'hero') ?? media(shown[0]?.cover, 'hero') ?? { src: '/photos/grandvalira-pas-de-la-casa-grau-roig-3.jpg', alt: '' }
  const why = settings.whyUs?.length ? settings.whyUs.map((w) => ({ icon: w.icon || '•', title: w.title, text: w.text || '' })) : d.whyDefault

  return (
    <>
      <section className="relative isolate flex min-h-[88svh] items-end overflow-hidden bg-ink text-white">
        {video ? (
          <video className="absolute inset-0 -z-10 h-full w-full object-cover" src={video.src} poster={poster.src} autoPlay muted loop playsInline preload="metadata" />
        ) : (
          <img className="absolute inset-0 -z-10 h-full w-full object-cover" src={poster.src} alt="" fetchPriority="high" />
        )}
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/80 via-black/30 to-black/10" />
        <div className="container-x pb-14 pt-32 md:pb-20">
          <p className="mb-4 text-sm text-white/80" dir="ltr" style={{ textAlign: 'start' }}>{d.slogan}</p>
          <h1 className="max-w-3xl text-4xl font-bold leading-tight md:text-6xl">{settings.heroTitle || d.hero.title}</h1>
          <p className="mt-4 max-w-xl text-lg text-white/85">{settings.heroSubtitle || d.hero.subtitle}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={`/${locale}/trips`} className="btn btn-primary">{d.cta.seeTrips}</Link>
            <a href={waLink(settings.whatsapp, d.waMessage())} target="_blank" rel="noopener" className="btn btn-light">
              <WhatsAppIcon className="h-5 w-5 text-[#25D366]" /> {d.cta.whatsapp}
            </a>
          </div>
        </div>
      </section>

      <section className="container-x py-16 md:py-24">
        <div className="mb-8 flex items-end justify-between gap-4">
          <h2 className="text-3xl font-bold md:text-4xl">{d.home.upcoming}</h2>
          {trips.length > 0 && <Link href={`/${locale}/trips`} className="text-sm font-semibold text-pine">{d.nav.trips} <span className="inline-block rtl:rotate-180">→</span></Link>}
        </div>
        {shown.length ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((t) => <TripCard key={t.id} trip={t} locale={locale} dict={d} />)}
          </div>
        ) : (
          <p className="rounded-2xl bg-white p-8 text-mute ring-1 ring-line">{d.home.noTrips}</p>
        )}
      </section>

      <section className="bg-white py-16 md:py-24">
        <div className="container-x">
          <h2 className="mb-10 text-3xl font-bold md:text-4xl">{d.home.why}</h2>
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {why.map((w) => (
              <div key={w.title}>
                <div className="mb-3 text-3xl">{w.icon}</div>
                <h3 className="mb-1 text-lg font-semibold">{w.title}</h3>
                <p className="text-sm leading-relaxed text-mute">{w.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {gallery.docs.length > 0 && (
        <section className="container-x py-16 md:py-24">
          <div className="mb-8 flex items-end justify-between">
            <h2 className="text-3xl font-bold md:text-4xl">{d.home.groups}</h2>
            <Link href={`/${locale}/gallery`} className="text-sm font-semibold text-pine">{d.nav.gallery} <span className="inline-block rtl:rotate-180">→</span></Link>
          </div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {gallery.docs.map((m, i) => {
              const img = media(m, 'card')
              return img ? <img key={m.id} src={img.src} alt={img.alt} loading="lazy" className={`h-full w-full rounded-xl object-cover ${i === 0 ? 'col-span-2 row-span-2 aspect-square' : 'aspect-square'}`} /> : null
            })}
          </div>
        </section>
      )}

      {reviews.docs.length > 0 && (
        <section className="bg-ink py-16 text-paper md:py-24">
          <div className="container-x">
            <h2 className="mb-10 text-3xl font-bold md:text-4xl">{d.home.reviews}</h2>
            <div className="no-scrollbar -mx-5 flex snap-x gap-4 overflow-x-auto px-5 md:mx-0 md:grid md:grid-cols-3 md:px-0">
              {reviews.docs.map((r) => {
                const img = media(r.photo, 'thumb')
                return (
                  <figure key={r.id} className="min-w-[80%] snap-start rounded-2xl bg-white/5 p-6 ring-1 ring-white/10 md:min-w-0">
                    <blockquote className="leading-relaxed text-paper/90">“{r.quote}”</blockquote>
                    <figcaption className="mt-4 flex items-center gap-3 text-sm">
                      {img && <img src={img.src} alt="" className="h-9 w-9 rounded-full object-cover" />}
                      <span className="font-semibold">{r.name}</span>
                      {r.city && <span className="text-paper/50">· {r.city}</span>}
                    </figcaption>
                  </figure>
                )
              })}
            </div>
          </div>
        </section>
      )}
    </>
  )
}
