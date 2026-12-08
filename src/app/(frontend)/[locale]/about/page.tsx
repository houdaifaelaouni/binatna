import React from 'react'
import type { Metadata } from 'next'
import type { Locale } from '@/i18n/config'
import { getDict } from '@/i18n/dict'
import { getClient } from '@/lib/payload'
import { getSettings, media } from '@/lib/site'
import { pageMeta } from '@/lib/seo'
import { RichText } from '@/components/site/RichText'

type P = { params: Promise<{ locale: Locale }> }
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale } = await params
  return pageMeta(locale, '/about', getDict(locale).about.title)
}

export default async function About({ params }: P) {
  const { locale } = await params
  const d = getDict(locale)
  const payload = await getClient()
  const [settings, team] = await Promise.all([getSettings(locale), payload.find({ collection: 'team', locale, limit: 50, sort: 'order' })])
  const img = media(settings.aboutImage, 'hero')
  return (
    <div className="container-x py-12 md:py-16">
      <h1 className="text-4xl font-bold md:text-5xl">{settings.aboutTitle || d.about.title}</h1>
      <div className="mt-8 grid gap-10 md:grid-cols-2">
        <div className="text-lg">{settings.aboutStory ? <RichText data={settings.aboutStory} /> : <p className="text-mute">{d.hero.subtitle}</p>}</div>
        {img && <img src={img.src} alt={img.alt} className="aspect-[4/5] w-full rounded-2xl object-cover" />}
      </div>
      {team.docs.length > 0 && (
        <section className="mt-16">
          <h2 className="mb-8 text-3xl font-bold">{d.about.team}</h2>
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {team.docs.map((m) => {
              const p = media(m.photo, 'card')
              return (
                <div key={m.id}>
                  {p && <img src={p.src} alt={m.name} className="mb-3 aspect-square w-full rounded-2xl object-cover" />}
                  <p className="font-semibold">{m.name}</p>
                  {m.role && <p className="text-sm text-pine">{m.role}</p>}
                  {m.bio && <p className="mt-2 text-sm text-mute">{m.bio}</p>}
                </div>
              )
            })}
          </div>
        </section>
      )}
    </div>
  )
}
