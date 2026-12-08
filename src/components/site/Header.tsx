'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import React, { useEffect, useState } from 'react'
import { localeNames, locales, type Locale } from '@/i18n/config'
import { getDict } from '@/i18n/dict'

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className="flex items-center gap-2">
      <img src="/binatna-mark.png" alt="" width={32} height={32} className={`h-8 w-8 ${light ? 'brightness-0 invert' : ''}`} />
      <span className="text-lg font-bold tracking-[0.18em]" dir="ltr">BINATNA</span>
    </span>
  )
}

export function Header({ locale, servicesEnabled }: { locale: Locale; servicesEnabled: boolean }) {
  const dict = getDict(locale)
  const pathname = usePathname() || `/${locale}`
  const [open, setOpen] = useState(false)
  useEffect(() => setOpen(false), [pathname])
  const rest = pathname.split('/').slice(2).join('/')
  const links: [string, string][] = [
    [`/${locale}/trips`, dict.nav.trips],
    [`/${locale}/about`, dict.nav.about],
    [`/${locale}/gallery`, dict.nav.gallery],
    [`/${locale}/faq`, dict.nav.faq],
    [`/${locale}/contact`, dict.nav.contact],
    [`/${locale}/services`, dict.nav.services],
  ]
  const setLang = (l: Locale) => {
    document.cookie = `lang=${l};path=/;max-age=31536000;samesite=lax`
  }
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper/90 backdrop-blur">
      <div className="container-x flex h-16 items-center justify-between gap-4">
        <Link href={`/${locale}`} aria-label="Binatna">
          <Logo />
        </Link>
        <nav className="hidden items-center gap-6 text-sm lg:flex">
          {links.map(([href, label]) => (
            <Link key={href} href={href} className={`hover:text-pine ${pathname.startsWith(href) ? 'font-semibold text-pine' : ''}`}>
              {label}
              {href.endsWith('/services') && !servicesEnabled ? <span className="ms-1 rounded-full bg-line px-1.5 py-0.5 text-[10px]">{dict.soon}</span> : null}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <div className="flex rounded-full border border-line bg-white p-0.5 text-xs" role="group" aria-label={dict.lang}>
            {locales.map((l) => (
              <Link
                key={l}
                href={`/${l}${rest ? `/${rest}` : ''}`}
                onClick={() => setLang(l)}
                hrefLang={l}
                className={`rounded-full px-2.5 py-1.5 ${l === locale ? 'bg-ink text-paper' : 'hover:bg-line'}`}
                aria-current={l === locale ? 'true' : undefined}
              >
                {l === 'ar' ? 'ع' : l.toUpperCase()}
                <span className="sr-only"> {localeNames[l]}</span>
              </Link>
            ))}
          </div>
          <button className="rounded-full p-2 lg:hidden" aria-label="Menu" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>
      </div>
      {open && (
        <nav className="border-t border-line bg-paper lg:hidden">
          <div className="container-x flex flex-col py-2">
            {links.map(([href, label]) => (
              <Link key={href} href={href} className="border-b border-line py-3.5 text-lg last:border-0">
                {label}
                {href.endsWith('/services') && !servicesEnabled ? <span className="ms-2 rounded-full bg-line px-2 py-0.5 text-xs">{dict.soon}</span> : null}
              </Link>
            ))}
          </div>
        </nav>
      )}
    </header>
  )
}
