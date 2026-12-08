import Link from 'next/link'
import React from 'react'
import type { Locale } from '@/i18n/config'
import type { Dict } from '@/i18n/dict'
import type { Setting } from '@/payload-types'
import { Logo } from './Header'
import { LEGAL_SLUGS } from '@/collections/Content'

export function Footer({ locale, dict, settings }: { locale: Locale; dict: Dict; settings: Setting }) {
  const year = new Date().getFullYear()
  const socials = [
    ['Instagram', settings.instagram],
    ['TikTok', settings.tiktok],
    ['Facebook', settings.facebook],
    ['WhatsApp', settings.whatsapp ? `https://wa.me/${settings.whatsapp.replace(/[^\d]/g, '')}` : null],
  ].filter(([, v]) => !!v) as [string, string][]
  return (
    <footer className="mt-24 bg-ink text-paper">
      <div className="container-x grid gap-10 py-14 md:grid-cols-3">
        <div>
          <Logo light />
          <p className="mt-4 text-sm text-paper/70" dir="ltr">{dict.slogan}</p>
          <p className="mt-1 text-sm text-paper/50">@binatna_bcn</p>
        </div>
        <div className="flex flex-col gap-2 text-sm">
          <Link href={`/${locale}/trips`}>{dict.nav.trips}</Link>
          <Link href={`/${locale}/about`}>{dict.nav.about}</Link>
          <Link href={`/${locale}/faq`}>{dict.nav.faq}</Link>
          <Link href={`/${locale}/contact`}>{dict.nav.contact}</Link>
          <div className="mt-3 flex flex-wrap gap-3">
            {socials.map(([name, href]) => (
              <a key={name} href={href} target="_blank" rel="noopener" className="rounded-full border border-paper/30 px-3 py-1 text-xs hover:bg-paper hover:text-ink">
                {name}
              </a>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-2 text-sm text-paper/80">
          <span className="eyebrow !text-paper/50">{dict.footer.legal}</span>
          {LEGAL_SLUGS.map((s) => (
            <Link key={s} href={`/${locale}/legal/${s}`}>{dict.legalNames[s]}</Link>
          ))}
        </div>
      </div>
      <div className="border-t border-paper/10">
        <p className="container-x py-5 text-[11px] leading-relaxed text-paper/50">
          {dict.footer.rights(year)}
          {settings.cif ? ` CIF ${settings.cif}.` : ''}
          {settings.address ? ` ${settings.address}.` : ''}
        </p>
      </div>
    </footer>
  )
}
