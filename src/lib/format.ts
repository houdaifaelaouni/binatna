import type { Locale } from '../i18n/config'

const intl = (l: Locale) => (l === 'ar' ? 'ar-MA' : l === 'fr' ? 'fr-FR' : 'es-ES')

export const fmtDate = (d: string | Date, l: Locale, opts: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'long' }) =>
  new Date(d).toLocaleDateString(intl(l), { timeZone: 'Europe/Madrid', ...opts })

export const fmtPrice = (n: number, l: Locale) =>
  new Intl.NumberFormat(intl(l), { style: 'currency', currency: 'EUR', maximumFractionDigits: n % 1 ? 2 : 0 }).format(n)

export const lines = (s?: string | null) => (s ?? '').split('\n').map((x) => x.replace(/^[-•*]\s*/, '').trim()).filter(Boolean)

export const waLink = (phone: string | null | undefined, text: string) =>
  `https://wa.me/${(phone || '+34664219269').replace(/[^\d]/g, '')}?text=${encodeURIComponent(text)}`
