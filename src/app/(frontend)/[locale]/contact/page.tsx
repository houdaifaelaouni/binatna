import React from 'react'
import type { Metadata } from 'next'
import type { Locale } from '@/i18n/config'
import { getDict } from '@/i18n/dict'
import { getSettings } from '@/lib/site'
import { pageMeta } from '@/lib/seo'
import { waLink } from '@/lib/format'
import { WhatsAppIcon } from '@/components/site/WhatsAppFab'

type P = { params: Promise<{ locale: Locale }> }
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale } = await params
  return pageMeta(locale, '/contact', getDict(locale).contact.title)
}

export default async function Contact({ params }: P) {
  const { locale } = await params
  const d = getDict(locale)
  const s = await getSettings(locale)
  const socials = [['Instagram', s.instagram], ['TikTok', s.tiktok], ['Facebook', s.facebook]].filter(([, v]) => v) as [string, string][]
  return (
    <div className="container-x max-w-2xl py-12 md:py-16">
      <h1 className="text-4xl font-bold md:text-5xl">{d.contact.title}</h1>
      <p className="mt-3 text-mute">{d.contact.text}</p>
      <a href={waLink(s.whatsapp, d.waMessage())} target="_blank" rel="noopener" className="btn mt-8 w-full bg-[#25D366] text-white">
        <WhatsAppIcon className="h-5 w-5" /> {d.cta.whatsapp} · <span dir="ltr">{s.whatsapp}</span>
      </a>
      {s.email && <a href={`mailto:${s.email}`} className="btn btn-ghost mt-3 w-full" dir="ltr">{s.email}</a>}
      <h2 className="mb-3 mt-10 font-semibold">{d.contact.follow}</h2>
      <div className="flex flex-wrap gap-3">
        {socials.map(([n, h]) => <a key={n} href={h} target="_blank" rel="noopener" className="btn btn-ghost !py-2">{n}</a>)}
      </div>
    </div>
  )
}
