import React, { Suspense } from 'react'
import type { Metadata } from 'next'
import type { Locale } from '@/i18n/config'
import { getDict } from '@/i18n/dict'
import { getTrips } from '@/lib/site'
import { pageMeta } from '@/lib/seo'
import { fmtDate, fmtPrice } from '@/lib/format'
import { TripCard } from '@/components/site/TripCard'
import { TripFilters } from '@/components/site/TripFilters'

type P = { params: Promise<{ locale: Locale }>; searchParams: Promise<Record<string, string | undefined>> }

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale } = await params
  const d = getDict(locale)
  return pageMeta(locale, '/trips', d.trips.title, d.trips.intro)
}

export default async function TripsPage({ params, searchParams }: P) {
  const { locale } = await params
  const sp = await searchParams
  const d = getDict(locale)
  const all = await getTrips(locale)
  const months = Array.from(new Set(all.map((t) => String(t.startDate).slice(0, 7))))
  const trips = all.filter((t) => {
    const days = t.days ?? 1
    if (sp.type === '1' && (days !== 1 || t.abroad)) return false
    if (sp.type === '2' && (days !== 2 || t.abroad)) return false
    if (sp.type === '3' && (days < 3 || t.abroad)) return false
    if (sp.type === 'abroad' && !t.abroad) return false
    if (sp.month && !String(t.startDate).startsWith(sp.month)) return false
    if (sp.max && t.price > Number(sp.max)) return false
    return true
  })
  return (
    <div className="container-x py-12 md:py-16">
      <h1 className="text-4xl font-bold md:text-5xl">{d.trips.title}</h1>
      <p className="mb-8 mt-3 text-mute">{d.trips.intro}</p>
      <Suspense>
        <TripFilters
          labels={{ month: d.trips.month, maxPrice: d.trips.maxPrice }}
          types={[
            { value: '', label: d.trips.all },
            { value: '1', label: d.trips.oneDay },
            { value: '2', label: d.trips.twoDays },
            { value: '3', label: d.trips.threePlus },
            { value: 'abroad', label: d.trips.abroad },
          ]}
          months={[{ value: '', label: d.trips.anyMonth }, ...months.map((m) => ({ value: m, label: fmtDate(`${m}-15`, locale, { month: 'long', year: 'numeric' }) }))]}
          prices={[{ value: '', label: d.trips.anyPrice }, ...[50, 100, 200, 400].map((p) => ({ value: String(p), label: `≤ ${fmtPrice(p, locale)}` }))]}
        />
      </Suspense>
      {trips.length ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {trips.map((t) => <TripCard key={t.id} trip={t} locale={locale} dict={d} />)}
        </div>
      ) : (
        <p className="rounded-2xl bg-white p-8 text-mute ring-1 ring-line">{all.length ? d.trips.empty : d.home.noTrips}</p>
      )}
    </div>
  )
}
