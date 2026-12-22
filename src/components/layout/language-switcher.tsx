"use client";

import { Globe } from "lucide-react";
import NextLink from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useTransition } from "react";
import { cn } from "@/lib/cn";
import { localeNames, localizePath, locales, splitLocale, type Locale } from "@/lib/i18n/config";
import { createT } from "@/lib/i18n/translate";
import { rememberLocale } from "@/lib/i18n/choice";
import { Flag } from "./flag";

/**
 * The page path without a locale prefix. Spanish pages are served from an
 * internal /es rewrite, so usePathname() can return "/es/..." there: strip it
 * too, or the links become "/ar/es/..." (404).
 */
function barePath(pathname: string): string {
  const { path } = splitLocale(pathname);
  const m = path.match(/^\/es(\/.*)?$/);
  return m ? m[1] || "/" : path;
}

/**
 * Menu order set by the owner (2026-12-22): Español, Darija (Morocco flag),
 * Arabic (Saudi flag), English, Français. The Morocco flag beside the menu is
 * a one-tap shortcut to Darija.
 */
const MENU_LOCALES: Locale[] = ["es", "ar", "arb", "en", "fr"];
/** Short code on the menu button (Darija = MA, standard Arabic = AR). */
const BUTTON_CODE: Record<Locale, string> = { es: "ES", ar: "MA", arb: "AR", en: "EN", fr: "FR" };
const SWITCHING_LANGUAGE: Record<Locale, string> = {
  ar: "كنبدلو اللغة…",
  arb: "جارٍ تغيير اللغة…",
  en: "Switching language…",
  es: "Cambiando de idioma…",
  fr: "Changement de langue…",
};

function Menu({ locale }: { locale: Locale }) {
  const t = createT(locale);
  const pathname = usePathname() ?? "/";
  const path = barePath(pathname);
  const router = useRouter();
  const detailsRef = useRef<HTMLDetailsElement>(null);
  const summaryRef = useRef<HTMLElement>(null);
  const [isSwitching, startSwitching] = useTransition();

  const closeMenu = useCallback(() => {
    const details = detailsRef.current;
    if (!details?.open) return;
    // Don't leave keyboard focus on a link that we're about to hide.
    if (details.contains(document.activeElement)) {
      summaryRef.current?.focus({ preventScroll: true });
    }
    details.open = false;
  }, []);

  useEffect(() => {
    window.addEventListener("scroll", closeMenu, { passive: true });
    return () => window.removeEventListener("scroll", closeMenu);
  }, [closeMenu]);

  function chooseLanguage(event: { preventDefault(): void }, nextLocale: Locale) {
    closeMenu();
    event.preventDefault();
    if (nextLocale !== locale) {
      startSwitching(() => router.push(localizePath(path, nextLocale)));
    }
  }

  return (
    <div className="relative flex items-center gap-1">
      {/* Morocco flag: straight to Darija, no menu (owner, 2026-12-19 / 12-22). */}
      <NextLink
        href={localizePath(path, "ar")}
        hrefLang="ar"
        lang="ar"
        prefetch={false}
        onClick={() => rememberLocale("ar")}
        onNavigate={(event) => chooseLanguage(event, "ar")}
        aria-label={localeNames.ar}
        aria-current={locale === "ar" ? "true" : undefined}
        className={cn(
          "flex h-9 items-center rounded-md px-1 transition hover:opacity-80",
          locale === "ar" && "ring-2 ring-brand-secondary ring-offset-1",
        )}
      >
        <Flag locale="ar" />
      </NextLink>
      <details ref={detailsRef} className="peer relative">
        <summary
          ref={summaryRef}
          className="flex h-10 cursor-pointer list-none items-center rounded-xl border border-secondary bg-primary px-2.5 text-fg-tertiary transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-secondary sm:px-3 [&::-webkit-details-marker]:hidden"
        >
          <span aria-hidden="true" dir="ltr" className="inline-flex items-center gap-1.5">
            <Globe className="size-5" strokeWidth={2} />
            <span className="text-sm leading-none font-semibold">{BUTTON_CODE[locale]}</span>
          </span>
          <span className="sr-only">
            {t("Idioma")}: {localeNames[locale]}
          </span>
        </summary>
        <ul className="absolute end-0 z-50 mt-2 min-w-40 rounded-xl bg-primary p-1 shadow-lg ring-1 ring-secondary">
          {MENU_LOCALES.map((l) => (
            <li key={l}>
              <NextLink
                href={localizePath(path, l)}
                hrefLang={l}
                lang={l}
                prefetch={false}
                onClick={() => rememberLocale(l)}
                onNavigate={(event) => chooseLanguage(event, l)}
                aria-current={l === locale ? "true" : undefined}
                className={cn(
                  "flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium hover:bg-secondary",
                  l === locale ? "text-brand-secondary" : "text-secondary",
                )}
              >
                <Flag locale={l} />
                {localeNames[l]}
              </NextLink>
            </li>
          ))}
        </ul>
      </details>
      <span
        role="status"
        className={cn(
          isSwitching
            ? "pointer-events-none absolute end-0 top-full z-50 mt-2 rounded-md bg-primary px-3 py-2 text-sm text-primary whitespace-nowrap shadow-lg ring-1 ring-secondary peer-open:sr-only"
            : "sr-only",
        )}
      >
        {isSwitching ? SWITCHING_LANGUAGE[locale] : ""}
      </span>
    </div>
  );
}

/** Language menu. Keeps the current page: /en/blog -> /fr/blog. */
export function LanguageSwitcher({ locale }: { locale: Locale }) {
  return (
    <Suspense fallback={null}>
      <Menu locale={locale} />
    </Suspense>
  );
}

function Links({ locale }: { locale: Locale }) {
  const pathname = usePathname() ?? "/";
  const path = barePath(pathname);
  return (
    <ul className="flex flex-wrap gap-2">
      {locales.map((l) => (
        <li key={l}>
          <NextLink
            href={localizePath(path, l)}
            hrefLang={l}
            lang={l}
            prefetch={false}
            onClick={() => rememberLocale(l)}
            aria-current={l === locale ? "true" : undefined}
            className={cn(
              "inline-flex h-9 items-center rounded-full px-3 text-sm font-medium ring-1 ring-secondary ring-inset hover:bg-secondary",
              l === locale ? "bg-brand-primary text-brand-secondary" : "text-secondary",
            )}
          >
            {localeNames[l]}
          </NextLink>
        </li>
      ))}
    </ul>
  );
}

/** Language links for the mobile drawer. */
export function LanguageLinks({ locale }: { locale: Locale }) {
  return (
    <Suspense fallback={null}>
      <Links locale={locale} />
    </Suspense>
  );
}
