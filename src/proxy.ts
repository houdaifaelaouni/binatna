import { NextResponse, type NextRequest } from 'next/server'
import { defaultLocale, locales } from './i18n/config'

function pickLocale(req: NextRequest) {
  const saved = req.cookies.get('lang')?.value
  if (saved && (locales as readonly string[]).includes(saved)) return saved
  const header = req.headers.get('accept-language') || ''
  const prefs = header
    .split(',')
    .map((p) => {
      const [tag, q] = p.trim().split(';q=')
      return { lang: tag.toLowerCase().slice(0, 2), q: q ? parseFloat(q) : 1 }
    })
    .sort((a, b) => b.q - a.q)
  for (const p of prefs) if ((locales as readonly string[]).includes(p.lang)) return p.lang
  return defaultLocale
}

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl
  const first = pathname.split('/')[1]
  if ((locales as readonly string[]).includes(first)) return NextResponse.next()
  const url = req.nextUrl.clone()
  url.pathname = `/${pickLocale(req)}${pathname === '/' ? '' : pathname}`
  return NextResponse.redirect(url)
}

export const config = {
  // Everything except the admin, APIs, Next internals and files with an extension.
  matcher: ['/((?!admin|api|_next|.*\\..*).*)'],
}
