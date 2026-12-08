import type { Metadata, Viewport } from 'next'
import { IBM_Plex_Sans_Arabic, Inter } from 'next/font/google'
import { notFound } from 'next/navigation'
import React from 'react'
import '../globals.css'
import { SITE_URL, dirOf, htmlLang, isLocale, type Locale } from '@/i18n/config'
import { getDict } from '@/i18n/dict'
import { getSettings } from '@/lib/site'
import { Header } from '@/components/site/Header'
import { Footer } from '@/components/site/Footer'
import { WhatsAppFab } from '@/components/site/WhatsAppFab'
import { Consent } from '@/components/site/Consent'

const latin = Inter({ subsets: ['latin'], variable: '--font-latin', display: 'swap' })
const arabic = IBM_Plex_Sans_Arabic({ subsets: ['arabic'], weight: ['400', '500', '600', '700'], variable: '--font-arabic', display: 'swap' })

export const viewport: Viewport = { themeColor: '#111111', width: 'device-width', initialScale: 1 }

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params
  if (!isLocale(locale)) return {}
  const d = getDict(locale)
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: `Binatna · ${d.hero.title}`, template: '%s · Binatna' },
    description: d.hero.subtitle,
    icons: { icon: '/favicon.png' },
    openGraph: { siteName: 'Binatna', locale: htmlLang[locale].replace('-', '_'), type: 'website' },
  }
}

// Always rendered on request, so edits in the admin show up at once.
export const dynamic = 'force-dynamic'

export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const l = locale as Locale
  const d = getDict(l)
  const settings = await getSettings(l)
  return (
    <html lang={htmlLang[l]} dir={dirOf(l)} className={`${latin.variable} ${arabic.variable}`}>
      <body className="min-h-screen antialiased">
        <Header locale={l} servicesEnabled={!!settings.servicesEnabled} />
        <main>{children}</main>
        <Footer locale={l} dict={d} settings={settings} />
        <WhatsAppFab phone={settings.whatsapp} text={d.waMessage()} label={d.cta.whatsapp} />
        <Consent
          locale={l}
          text={d.cookies}
          ids={{ meta: settings.metaPixelId || process.env.NEXT_PUBLIC_META_PIXEL_ID, tiktok: settings.tiktokPixelId || process.env.NEXT_PUBLIC_TIKTOK_PIXEL_ID, ga: settings.gaId || process.env.NEXT_PUBLIC_GA_ID }}
        />
      </body>
    </html>
  )
}
