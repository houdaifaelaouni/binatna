import type { Metadata } from 'next'
import { SITE_URL, htmlLang, locales, type Locale } from '../i18n/config'

/** canonical + hreflang for a path without locale, e.g. "/trips". */
export function alternates(locale: Locale, path = ''): Metadata['alternates'] {
  const languages: Record<string, string> = {}
  for (const l of locales) languages[htmlLang[l]] = `${SITE_URL}/${l}${path}`
  languages['x-default'] = `${SITE_URL}/ar${path}`
  return { canonical: `${SITE_URL}/${locale}${path}`, languages }
}

export const pageMeta = (locale: Locale, path: string, title: string, description?: string): Metadata => ({
  title,
  description,
  alternates: alternates(locale, path),
  openGraph: { title, description, url: `${SITE_URL}/${locale}${path}` },
})
