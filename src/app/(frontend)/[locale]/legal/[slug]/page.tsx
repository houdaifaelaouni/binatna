import { notFound } from 'next/navigation'
import React from 'react'
import type { Metadata } from 'next'
import type { Locale } from '@/i18n/config'
import { getDict } from '@/i18n/dict'
import { getClient } from '@/lib/payload'
import { getSettings } from '@/lib/site'
import { pageMeta } from '@/lib/seo'
import { RichText } from '@/components/site/RichText'
import { LEGAL_SLUGS } from '@/collections/Content'

type P = { params: Promise<{ locale: Locale; slug: string }> }
type Slug = (typeof LEGAL_SLUGS)[number]

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale, slug } = await params
  const name = getDict(locale).legalNames[slug as Slug]
  return name ? pageMeta(locale, `/legal/${slug}`, name) : {}
}

export default async function Legal({ params }: P) {
  const { locale, slug } = await params
  if (!(LEGAL_SLUGS as readonly string[]).includes(slug)) notFound()
  const d = getDict(locale)
  const payload = await getClient()
  const [res, s] = await Promise.all([payload.find({ collection: 'legal-pages', where: { slug: { equals: slug } }, locale, limit: 1 }), getSettings(locale)])
  const page = res.docs[0]
  return (
    <div className="container-x max-w-3xl py-12 md:py-16">
      <h1 className="mb-8 text-3xl font-bold md:text-4xl">{page?.title || d.legalNames[slug as Slug]}</h1>
      <div className="mb-8 rounded-2xl bg-white p-5 text-sm ring-1 ring-line" dir="ltr" style={{ textAlign: 'start' }}>
        <p><b>{s.companyName || 'Tripcelona SL'}</b>{s.cif ? ` · CIF ${s.cif}` : ''}</p>
        {s.address && <p>{s.address}</p>}
        {s.email && <p>{s.email}</p>}
      </div>
      {page?.content ? <RichText data={page.content} /> : null}
    </div>
  )
}
