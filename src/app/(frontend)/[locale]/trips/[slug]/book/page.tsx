import { notFound, redirect } from 'next/navigation'
import React from 'react'
import type { Metadata } from 'next'
import type { Locale } from '@/i18n/config'
import { getDict } from '@/i18n/dict'
import { getSettings, getTrip, isBookable, media } from '@/lib/site'
import { redsysConfigured } from '@/lib/redsys'
import { BookingWizard } from '@/components/site/BookingWizard'
import { fmtDate } from '@/lib/format'
import type { DeparturePoint } from '@/payload-types'

type P = { params: Promise<{ locale: Locale; slug: string }> }

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale } = await params
  return { title: getDict(locale).book.title, robots: { index: false } }
}

export const dynamic = 'force-dynamic'

export default async function BookPage({ params }: P) {
  const { locale, slug } = await params
  const [trip, settings] = await Promise.all([getTrip(locale, slug), getSettings(locale)])
  if (!trip) notFound()
  if (!isBookable(trip)) redirect(`/${locale}/trips/${slug}`)
  const online = redsysConfigured()
  const methods = [
    ...(online && settings.cardEnabled !== false ? (['card'] as const) : []),
    ...(online && settings.bizumEnabled ? (['bizum'] as const) : []),
    ...(settings.payLaterEnabled !== false || !online ? (['later'] as const) : []),
  ]
  const cover = media(trip.cover, 'thumb')
  return (
    <div className="container-x max-w-2xl py-8 md:py-12">
      <div className="mb-8 flex items-center gap-4">
        {cover && <img src={cover.src} alt="" className="h-16 w-16 rounded-xl object-cover" />}
        <div>
          <p className="eyebrow">{fmtDate(trip.startDate, locale)}</p>
          <h1 className="text-xl font-bold leading-snug">{trip.title}</h1>
        </div>
      </div>
      <BookingWizard
        locale={locale}
        trip={{
          id: trip.id,
          title: trip.title,
          price: trip.price,
          maxSeats: Math.min(trip.seatsLeft, trip.maxPerBooking ?? 10),
          pickups: (trip.pickups ?? []).map((p) => {
            const pt = p.point as DeparturePoint
            return { id: pt.id, name: pt.name, address: pt.address ?? '', time: p.time }
          }),
        }}
        methods={methods}
        legal={{ terms: `/${locale}/legal/terms`, privacy: `/${locale}/legal/privacy` }}
      />
    </div>
  )
}
