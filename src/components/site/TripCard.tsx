import Link from 'next/link'
import React from 'react'
import type { Locale } from '@/i18n/config'
import type { Dict } from '@/i18n/dict'
import { fmtDate, fmtPrice } from '@/lib/format'
import { media, type TripWithSeats } from '@/lib/site'

export function SeatsBadge({ trip, dict }: { trip: TripWithSeats; dict: Dict }) {
  if (trip.status === 'closed') return <span className="rounded-full bg-line px-2.5 py-1 text-xs">{dict.trips.closed}</span>
  if (trip.seatsLeft <= 0) return <span className="rounded-full bg-ink px-2.5 py-1 text-xs text-paper">{dict.trips.full}</span>
  return (
    <span className={`rounded-full px-2.5 py-1 text-xs ${trip.seatsLeft <= 10 ? 'bg-pine text-white' : 'bg-white text-ink'}`}>{dict.trips.seatsLeft(trip.seatsLeft)}</span>
  )
}

export function TripCard({ trip, locale, dict }: { trip: TripWithSeats; locale: Locale; dict: Dict }) {
  const img = media(trip.cover, 'card')
  const days = trip.days ?? 1
  return (
    <Link href={`/${locale}/trips/${trip.slug}`} className="group flex flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-line transition hover:-translate-y-0.5 hover:shadow-lg">
      <div className="relative aspect-[4/3] overflow-hidden bg-line">
        {img && <img src={img.src} alt={img.alt || trip.title} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />}
        <div className="absolute start-3 top-3"><SeatsBadge trip={trip} dict={dict} /></div>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <p className="eyebrow">
          {fmtDate(trip.startDate, locale)} · {days} {days === 1 ? dict.trips.day : dict.trips.days}
        </p>
        <h3 className="text-lg font-semibold leading-snug">{trip.title}</h3>
        <p className="line-clamp-2 text-sm text-mute">{trip.summary}</p>
        <div className="mt-auto flex items-end justify-between pt-3">
          <p>
            <span className="text-2xl font-bold">{fmtPrice(trip.price, locale)}</span>
            <span className="ms-1 text-xs text-mute">{dict.trips.perPerson}</span>
          </p>
          <span className="text-sm font-semibold text-pine">{dict.cta.details} <span className="inline-block rtl:rotate-180">→</span></span>
        </div>
      </div>
    </Link>
  )
}
