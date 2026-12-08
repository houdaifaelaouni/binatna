export const locales = ['ar', 'es', 'fr'] as const
export type Locale = (typeof locales)[number]
export const defaultLocale: Locale = 'ar'
export const isLocale = (v: string | undefined): v is Locale => !!v && (locales as readonly string[]).includes(v)
export const dirOf = (l: Locale) => (l === 'ar' ? 'rtl' : 'ltr')
export const localeNames: Record<Locale, string> = { ar: 'العربية', es: 'Español', fr: 'Français' }
export const htmlLang: Record<Locale, string> = { ar: 'ar', es: 'es-ES', fr: 'fr-FR' }
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://binatnaa.com').replace(/\/$/, '')
