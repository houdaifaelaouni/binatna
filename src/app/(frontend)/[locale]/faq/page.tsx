import React from 'react'
import type { Metadata } from 'next'
import type { Locale } from '@/i18n/config'
import { getDict } from '@/i18n/dict'
import { getClient } from '@/lib/payload'
import { pageMeta } from '@/lib/seo'

type P = { params: Promise<{ locale: Locale }> }
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale } = await params
  return pageMeta(locale, '/faq', getDict(locale).faq.title)
}

export default async function Faq({ params }: P) {
  const { locale } = await params
  const d = getDict(locale)
  const payload = await getClient()
  const faqs = await payload.find({ collection: 'faqs', locale, limit: 100, sort: 'order' })
  const ld = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.docs.map((f) => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: f.answer } })) }
  return (
    <div className="container-x max-w-3xl py-12 md:py-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <h1 className="mb-8 text-4xl font-bold md:text-5xl">{d.faq.title}</h1>
      <div className="divide-y divide-line rounded-2xl bg-white ring-1 ring-line">
        {faqs.docs.map((f) => (
          <details key={f.id} className="group p-5">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
              {f.question}
              <span className="text-xl text-pine transition group-open:rotate-45">+</span>
            </summary>
            <p className="mt-3 whitespace-pre-line leading-relaxed text-mute">{f.answer}</p>
          </details>
        ))}
      </div>
    </div>
  )
}
