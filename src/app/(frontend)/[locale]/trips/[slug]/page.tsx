import Link from 'next/link'
import { notFound } from 'next/navigation'
import React from 'react'
import type { Metadata } from 'next'
import { SITE_URL, type Locale } from '@/i18n/config'
import { getDict } from '@/i18n/dict'
import { getSettings, getTrip, isBookable, media } from '@/lib/site'
import { alternates } from '@/lib/seo'
import { fmtDate, fmtPrice, lines, waLink } from '@/lib/format'
import { RichText } from '@/components/site/RichText'
import { SeatsBadge } from '@/components/site/TripCard'
import { WaitlistForm } from '@/components/site/WaitlistForm'
import type { DeparturePoint } from '@/payload-types'

type P = { params: Promise<{ locale: Locale; slug: string }> }

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale, slug } = await params
  const t = await getTrip(locale, slug)
  if (!t) return {}
  const img = media(t.cover, 'card')
  return {
    title: t.metaTitle || t.title,
    description: t.metaDescription || t.summary,
    alternates: alternates(locale, `/trips/${slug}`),
    openGraph: { title: t.metaTitle || t.title, description: t.metaDescription || t.summary, images: img ? [img.src] : undefined },
  }
}

export default async function TripPage({ params }: P) {
  const { locale, slug } = await params
  const d = getDict(locale)
  const [trip, settings] = await Promise.all([getTrip(locale, slug), getSettings(locale)])
  if (!trip) notFound()
  const bookable = isBookable(trip)
  const days = trip.days ?? 1
  const photos = [trip.cover, ...(trip.photos ?? [])].map((m) => media(m, 'card')).filter(Boolean) as { src: string; alt: string }[]
  const hero = media(trip.cover, 'hero')
  const video = media(trip.video)
  const byDay = new Map<number, NonNullable<typeof trip.program>>()
  for (const s of trip.program ?? []) {
    const k = s.day ?? 1
    byDay.set(k, [...(byDay.get(k) ?? []), s])
  }
  const lists: [string, string[], string][] = [
    [d.trip.included, lines(trip.included), '✓'],
    [d.trip.notIncluded, lines(trip.notIncluded), '✕'],
    [d.trip.bring, lines(trip.bring), '•'],
  ]
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'TouristTrip',
    name: trip.title,
    description: trip.summary,
    image: hero ? [hero.src.startsWith('http') ? hero.src : `${SITE_URL}${hero.src}`] : undefined,
    provider: { '@type': 'Organization', name: 'Binatna', url: SITE_URL },
    offers: { '@type': 'Offer', price: trip.price, priceCurrency: 'EUR', availability: bookable ? 'https://schema.org/InStock' : 'https://schema.org/SoldOut', url: `${SITE_URL}/${locale}/trips/${slug}` },
  }

  return (
    <article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <section className="relative isolate overflow-hidden bg-ink text-white">
        {hero && <img src={hero.src} alt={hero.alt || trip.title} className="absolute inset-0 -z-10 h-full w-full object-cover" fetchPriority="high" />}
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/85 via-black/40 to-black/10" />
        <div className="container-x flex min-h-[60svh] flex-col justify-end pb-10 pt-28">
          <div className="mb-3"><SeatsBadge trip={trip} dict={d} /></div>
          <h1 className="max-w-3xl text-3xl font-bold leading-tight md:text-5xl">{trip.title}</h1>
          <p className="mt-3 max-w-2xl text-white/85">{trip.summary}</p>
        </div>
      </section>

      <div className="container-x grid gap-12 py-10 lg:grid-cols-[1fr_360px]">
        <div className="min-w-0">
          <dl className="grid grid-cols-3 gap-3 rounded-2xl bg-white p-4 text-center ring-1 ring-line">
            <div><dt className="text-xs text-mute">{d.trip.date}</dt><dd className="mt-1 font-semibold">{fmtDate(trip.startDate, locale, { day: 'numeric', month: 'short' })}</dd></div>
            <div><dt className="text-xs text-mute">{d.trip.duration}</dt><dd className="mt-1 font-semibold">{days} {days === 1 ? d.trips.day : d.trips.days}</dd></div>
            <div><dt className="text-xs text-mute">{d.trip.price}</dt><dd className="mt-1 font-semibold">{fmtPrice(trip.price, locale)}</dd></div>
          </dl>

          {(photos.length > 1 || video) && (
            <section className="mt-10">
              <h2 className="mb-4 text-2xl font-bold">{d.trip.gallery}</h2>
              <div className="no-scrollbar -mx-5 flex snap-x gap-3 overflow-x-auto px-5">
                {video && <video src={video.src} controls playsInline preload="metadata" className="aspect-[3/4] h-72 shrink-0 snap-start rounded-xl bg-black object-cover" />}
                {photos.map((p, i) => (
                  <img key={i} src={p.src} alt={p.alt || trip.title} loading="lazy" className="aspect-[4/3] h-72 shrink-0 snap-start rounded-xl object-cover" />
                ))}
              </div>
            </section>
          )}

          {trip.description && (
            <section className="mt-10"><RichText data={trip.description} /></section>
          )}

          {byDay.size > 0 && (
            <section className="mt-10">
              <h2 className="mb-6 text-2xl font-bold">{d.trip.program}</h2>
              {[...byDay.entries()].sort(([a], [b]) => a - b).map(([day, steps]) => (
                <div key={day} className="mb-8">
                  {byDay.size > 1 && <h3 className="mb-4 font-semibold text-pine">{d.trip.dayN(day)}</h3>}
                  <ol className="relative border-s border-line ps-6">
                    {steps.map((s) => (
                      <li key={s.id} className="relative mb-6 last:mb-0">
                        <span className="absolute -start-[29px] top-1.5 h-3 w-3 rounded-full bg-pine ring-4 ring-paper" />
                        {s.time && <p className="text-sm font-semibold tabular-nums text-pine" dir="ltr" style={{ textAlign: 'start' }}>{s.time}</p>}
                        <p className="font-semibold">{s.title}</p>
                        {s.detail && <p className="mt-1 text-sm leading-relaxed text-mute">{s.detail}</p>}
                      </li>
                    ))}
                  </ol>
                </div>
              ))}
              {trip.returnInfo && <p className="text-sm"><span className="font-semibold">{d.trip.return}:</span> {trip.returnInfo}</p>}
            </section>
          )}

          {(trip.pickups?.length ?? 0) > 0 && (
            <section className="mt-10">
              <h2 className="mb-4 text-2xl font-bold">{d.trip.pickups}</h2>
              <ul className="divide-y divide-line rounded-2xl bg-white ring-1 ring-line">
                {trip.pickups!.map((p) => {
                  const pt = p.point as DeparturePoint
                  return (
                    <li key={p.id} className="flex items-center justify-between gap-4 p-4">
                      <div>
                        <p className="font-semibold">{pt?.name}</p>
                        {pt?.address && (pt.mapsUrl ? <a href={pt.mapsUrl} target="_blank" rel="noopener" className="text-sm text-mute underline">{pt.address}</a> : <p className="text-sm text-mute">{pt.address}</p>)}
                      </div>
                      <span className="rounded-full bg-paper px-3 py-1 font-semibold tabular-nums" dir="ltr">{p.time}</span>
                    </li>
                  )
                })}
              </ul>
            </section>
          )}

          <section className="mt-10 grid gap-6 md:grid-cols-3">
            {lists.filter(([, items]) => items.length).map(([title, items, mark]) => (
              <div key={title} className="rounded-2xl bg-white p-5 ring-1 ring-line">
                <h3 className="mb-3 font-semibold">{title}</h3>
                <ul className="space-y-2 text-sm">
                  {items.map((it) => (
                    <li key={it} className="flex gap-2"><span className={mark === '✕' ? 'text-mute' : 'text-pine'}>{mark}</span><span>{it}</span></li>
                  ))}
                </ul>
              </div>
            ))}
          </section>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl bg-white p-6 ring-1 ring-line">
            <p className="text-sm text-mute">{d.trip.price}</p>
            <p className="text-3xl font-bold">{fmtPrice(trip.price, locale)} <span className="text-sm font-normal text-mute">{d.trips.perPerson}</span></p>
            <div className="my-4"><SeatsBadge trip={trip} dict={d} /></div>
            {bookable ? (
              <Link href={`/${locale}/trips/${slug}/book`} className="btn btn-primary w-full">{d.cta.book}</Link>
            ) : trip.status === 'published' ? (
              <div>
                <p className="font-semibold">{d.trip.fullTitle}</p>
                <p className="mb-4 text-sm text-mute">{d.trip.fullText}</p>
                <WaitlistForm tripId={trip.id} locale={locale} />
              </div>
            ) : null}
            <a href={waLink(settings.whatsapp, d.waMessage(trip.title))} target="_blank" rel="noopener" className="btn btn-ghost mt-3 w-full">{d.cta.whatsapp}</a>
          </div>
        </aside>
      </div>

      {bookable && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/95 p-3 pe-20 backdrop-blur lg:hidden">
          <div className="flex items-center gap-3">
            <div className="shrink-0">
              <p className="text-lg font-bold leading-none">{fmtPrice(trip.price, locale)}</p>
              <p className="text-[11px] text-mute">{d.trips.seatsLeft(trip.seatsLeft)}</p>
            </div>
            <Link href={`/${locale}/trips/${slug}/book`} className="btn btn-primary flex-1 !py-3">{d.cta.book}</Link>
          </div>
        </div>
      )}
    </article>
  )
}
