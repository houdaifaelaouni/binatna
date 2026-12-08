import { notFound } from 'next/navigation'
import React from 'react'
import type { Metadata } from 'next'
import type { Locale } from '@/i18n/config'
import { getDict } from '@/i18n/dict'
import { getClient } from '@/lib/payload'
import { getSettings } from '@/lib/site'
import { redsysConfigured } from '@/lib/redsys'
import { fmtDate, fmtPrice, waLink } from '@/lib/format'
import { PayButtons, PurchaseTracker } from '@/components/site/PayButtons'
import type { DeparturePoint, Trip } from '@/payload-types'

type P = { params: Promise<{ locale: Locale; ref: string }>; searchParams: Promise<{ k?: string; r?: string }> }

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { robots: { index: false } }

export default async function BookingPage({ params, searchParams }: P) {
  const { locale, ref } = await params
  const { k, r } = await searchParams
  const d = getDict(locale)
  const payload = await getClient()
  const found = await payload.find({ collection: 'bookings', where: { reference: { equals: ref } }, limit: 1, depth: 1, locale, overrideAccess: true })
  const b = found.docs[0]
  if (!b || !k || b.accessToken !== k) notFound()
  const trip = b.trip as Trip
  const point = b.departurePoint as DeparturePoint | null
  const settings = await getSettings(locale)
  const remaining = (b.amountTotal ?? 0) - (b.amountPaid ?? 0)
  const s = b.status
  const head =
    s === 'paid' ? [d.booking.paid, d.booking.paidText]
    : s === 'confirmed' ? [d.booking.confirmed, d.booking.confirmedText]
    : s === 'to_call' ? [d.booking.toCall, d.booking.toCallText]
    : s === 'cancelled' ? [d.booking.cancelled, '']
    : r === 'ko' ? [d.booking.failed, d.booking.failedText]
    : [d.booking.pending, d.booking.pendingText]
  const canPay = redsysConfigured() && remaining > 0 && (s === 'pending_payment' || s === 'confirmed' || s === 'to_call')
  const methods = [...(settings.cardEnabled !== false ? (['card'] as const) : []), ...(settings.bizumEnabled ? (['bizum'] as const) : [])]

  return (
    <div className="container-x max-w-2xl py-12">
      {s === 'paid' && <PurchaseTracker value={b.amountPaid ?? 0} id={b.reference!} />}
      {s === 'pending_payment' && r === 'ok' && <meta httpEquiv="refresh" content="5" />}
      <div className={`rounded-2xl p-6 ${s === 'paid' || s === 'confirmed' || s === 'to_call' ? 'bg-pine text-white' : 'bg-white ring-1 ring-line'}`}>
        <h1 className="text-2xl font-bold">{head[0]}</h1>
        {head[1] && <p className="mt-2 opacity-90">{head[1]}</p>}
        <p className="mt-4 text-sm opacity-80">{d.booking.ref}: <b dir="ltr">{b.reference}</b></p>
      </div>

      <dl className="mt-6 divide-y divide-line rounded-2xl bg-white ring-1 ring-line">
        {[
          [d.trip.date, fmtDate(trip.startDate, locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })],
          [d.booking.trip, trip.title],
          ...(point ? [[d.trip.pickups, `${point.name}${trip.pickups?.find((p) => (typeof p.point === 'object' ? p.point.id : p.point) === point.id)?.time ? ` · ${trip.pickups?.find((p) => (typeof p.point === 'object' ? p.point.id : p.point) === point.id)?.time}` : ''}`]] : []),
          [d.book.steps[1], (b.travellers ?? []).map((t) => t.name).join('، ')],
          [d.book.total, fmtPrice(b.amountTotal ?? 0, locale)],
          ...(remaining > 0 && s !== 'cancelled' ? [[d.booking.remaining, fmtPrice(remaining, locale)]] : []),
        ].map(([k2, v]) => (
          <div key={k2} className="flex justify-between gap-4 p-4 text-sm"><dt className="text-mute">{k2}</dt><dd className="text-end font-semibold">{v}</dd></div>
        ))}
      </dl>

      {canPay && methods.length > 0 && (
        <div className="mt-6">
          <PayButtons reference={b.reference!} token={k} locale={locale} methods={methods} label={r === 'ko' ? d.booking.retry : d.book.payNow} />
        </div>
      )}
      <a href={waLink(settings.whatsapp, `${d.waMessage(trip.title)} (${b.reference})`)} target="_blank" rel="noopener" className="btn btn-ghost mt-4 w-full">{d.cta.whatsapp}</a>
    </div>
  )
}
