import React from 'react'
import type { Metadata } from 'next'
import type { Locale } from '@/i18n/config'
import { getDict } from '@/i18n/dict'
import { getClient } from '@/lib/payload'
import { getSettings } from '@/lib/site'
import { pageMeta } from '@/lib/seo'
import { waLink } from '@/lib/format'

type P = { params: Promise<{ locale: Locale }> }
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale } = await params
  return pageMeta(locale, '/services', getDict(locale).services.title)
}

export default async function Services({ params }: P) {
  const { locale } = await params
  const d = getDict(locale)
  const s = await getSettings(locale)
  const payload = await getClient()
  const services = s.servicesEnabled ? (await payload.find({ collection: 'services', locale, limit: 50 })).docs : []
  return (
    <div className="container-x py-12 md:py-16">
      <h1 className="text-4xl font-bold md:text-5xl">{d.services.title}</h1>
      {!s.servicesEnabled ? (
        <div className="mt-8 rounded-2xl bg-white p-8 ring-1 ring-line">
          <span className="rounded-full bg-pine px-3 py-1 text-xs text-white">{d.soon}</span>
          <p className="mt-4 text-lg">{d.services.text}</p>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((x) => (
            <div key={x.id} className="rounded-2xl bg-white p-6 ring-1 ring-line">
              <div className="text-3xl">{x.icon}</div>
              <h2 className="mt-3 text-lg font-semibold">{x.title}</h2>
              <p className="mt-2 text-sm text-mute">{x.summary}</p>
              <a href={waLink(s.whatsapp, x.title)} target="_blank" rel="noopener" className="btn btn-primary mt-4 !py-2">{d.cta.whatsapp}</a>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
