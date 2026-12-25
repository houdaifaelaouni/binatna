import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { canonicalRedirect, isGone, slugLookup } from "@/lib/seo/legacy";
import { lookupRedirect } from "@/lib/seo/redirect-registry";
import { slugExists } from "@/lib/seo/slug-registry";
import { LANG_COOKIE } from "@/lib/i18n/choice";
import { defaultLocale, isLocale, locales, splitLocale, type Locale } from "@/lib/i18n/config";

/** Routes that live outside the [lang] tree and are never language-prefixed. */
const UNLOCALIZED = /^\/(robots\.txt|sitemap\.xml|llms\.txt|wp-content\/|conductor\/)/;

export async function proxy(request: NextRequest) {
  const rawPath = request.nextUrl.pathname;
  if (rawPath === "/admin" || rawPath.startsWith("/admin/")) return adminGate(request);

  // "/es/…" is the same as the unprefixed Spanish URL: one canonical address.
  if (/^\/es(\/|$)/.test(rawPath)) {
    const bare = rawPath.slice(3) || "/";
    return NextResponse.redirect(new URL(bare + request.nextUrl.search, request.url), 308);
  }
  const { locale, path } = splitLocale(rawPath);
  const localized = !UNLOCALIZED.test(rawPath);

  // Language on arrival (owner, 2026-12-19): a visitor's own choice from the
  // language picker (cookie) wins; otherwise the phone/browser language
  // (ar, fr, en, es; anything else = Spanish). Only unprefixed (Spanish) URLs
  // redirect: /ar, /fr and /en links are always honoured as they are.
  if (locale === defaultLocale && localized && wantsRedirect(request)) {
    const chosen = request.cookies.get(LANG_COOKIE)?.value;
    const target = isLocale(chosen)
      ? chosen
      : preferredLocale(request.headers.get("accept-language"));
    if (target !== defaultLocale) {
      const to = `/${target}${path === "/" ? "" : path}${request.nextUrl.search}`;
      const res = NextResponse.redirect(new URL(to, request.url), 307);
      res.headers.set("Vary", "Accept-Language, Cookie");
      res.headers.set("Cache-Control", "private, no-store");
      return res;
    }
  }

  if (locale === defaultLocale) {
    if (isGone(path.replace(/\/+$/, ""))) {
      return new NextResponse("Gone", {
        status: 410,
        headers: { "Content-Type": "text/plain; charset=utf-8", "X-Robots-Tag": "noindex" },
      });
    }
    // Redirects the owner added in the admin win over the built-in legacy rules.
    const custom = await lookupRedirect(path.replace(/\/+$/, ""));
    if (custom) {
      if (custom.status === 410)
        return new NextResponse("Gone", {
          status: 410,
          headers: { "Content-Type": "text/plain; charset=utf-8", "X-Robots-Tag": "noindex" },
        });
      return NextResponse.redirect(new URL(custom.to, request.url), custom.status);
    }
    // Legacy WordPress URLs and trailing slashes: one 301 hop (US-33).
    // A plain URL, not nextUrl.clone(): NextURL would put the trailing slash back.
    const target = canonicalRedirect(path);
    if (target)
      return NextResponse.redirect(new URL(target + request.nextUrl.search, request.url), 301);
  } else if (localized) {
    // The owner's redirects also apply under /ar and /fr (same target, same language).
    const custom = await lookupRedirect(path.replace(/\/+$/, ""));
    if (custom && custom.status !== 410 && custom.to.startsWith("/")) {
      const to = `/${locale}${custom.to === "/" ? "" : custom.to}`;
      return NextResponse.redirect(new URL(to, request.url), custom.status);
    }
  }

  // Unknown slugs get a real 404 status instead of a streamed not-found page.
  const lookup = slugLookup(path);
  if (lookup && !(await slugExists(lookup.kind, lookup.slug))) {
    return NextResponse.rewrite(new URL(`/${locale}/__no-encontrada__/404`, request.url));
  }
  if (!localized) return NextResponse.next();
  // Every public page lives under /[lang]; Spanish is served from /es without showing it.
  return NextResponse.rewrite(
    new URL(`/${locale}${path === "/" ? "" : path}${request.nextUrl.search}`, request.url),
  );
}

/** Search engines and link previews always get the URL they asked for. */
const BOT = /bot|crawl|spider|slurp|facebookexternalhit|whatsapp|telegram|preview|lighthouse/i;

/** Only real page views by people are sent to their language. */
function wantsRedirect(request: NextRequest): boolean {
  if (request.method !== "GET" && request.method !== "HEAD") return false;
  if (BOT.test(request.headers.get("user-agent") ?? "")) return false;
  return true;
}

/**
 * The phone's main language if the site has it, else Spanish (owner,
 * 2026-12-19: German, Catalan... open in Spanish, not in a 2nd choice).
 */
export function preferredLocale(header: string | null): Locale {
  if (!header) return defaultLocale;
  const ranked = header
    .split(",")
    .map((part) => {
      const [tag, ...params] = part.trim().split(";");
      const q = params.find((p) => p.trim().startsWith("q="));
      return {
        tag: tag.trim().toLowerCase(),
        q: q ? Number(q.split("=")[1]) || 0 : 1,
      };
    })
    .sort((a, b) => b.q - a.q);
  const top = ranked.find(({ tag }) => tag && tag !== "*")?.tag;
  if (!top) return defaultLocale;
  const lang = top.slice(0, 2);
  // Arabic phones: Moroccan (or plain "ar") get Darija, other Arabic countries
  // get standard Arabic (owner, 2026-12-22: two separate languages).
  if (lang === "ar") return top === "ar" || top.startsWith("ar-ma") ? "ar" : "arb";
  return (locales as readonly string[]).includes(lang) ? (lang as Locale) : defaultLocale;
}

/**
 * Admin gate (US-24). Refreshes the Supabase session cookie and sends
 * signed-out visitors to the login page. This is only the first line: every
 * admin page and server action checks the role again on the server.
 */
async function adminGate(request: NextRequest) {
  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookiesToSet) {
          for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet)
            response.cookies.set(name, value, options);
        },
      },
    },
  );

  const { data } = await supabase.auth.getClaims();
  const path = request.nextUrl.pathname;
  const isPublicAdminPath = path === "/admin/login" || path.startsWith("/admin/auth/");
  if (!data?.claims && !isPublicAdminPath) {
    const login = request.nextUrl.clone();
    login.pathname = "/admin/login";
    login.search = "";
    if (path !== "/admin") login.searchParams.set("next", path + request.nextUrl.search);
    return NextResponse.redirect(login);
  }
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = {
  // Everything except Next internals, API routes and the health check.
  matcher: [
    "/((?!_next/|api/|health$|favicon\\.ico$|icon\\.png$|brand/|photos/|video/|admin-sw\\.js$|admin\\.webmanifest$).*)",
  ],
};
