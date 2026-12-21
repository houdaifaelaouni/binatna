"use client";

import { Globe } from "lucide-react";
import NextLink from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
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

/** Arabic has its own shortcut alongside the dropdown. */
const MENU_LOCALES: Locale[] = ["es", "fr", "en"];

function Menu({ locale }: { locale: Locale }) {
  const t = createT(locale);
  const pathname = usePathname() ?? "/";
  const path = barePath(pathname);
  return (
    <div className="flex items-center gap-1">
      {/* Morocco flag: straight to Arabic, no menu (owner, 2026-12-19). */}
      <NextLink
        href={localizePath(path, "ar")}
        hrefLang="ar"
        lang="ar"
        prefetch={false}
        onClick={() => rememberLocale("ar")}
        aria-label={localeNames.ar}
        aria-current={locale === "ar" ? "true" : undefined}
        className={cn(
          "flex h-9 items-center rounded-md px-1 transition hover:opacity-80",
          locale === "ar" && "ring-2 ring-brand-secondary ring-offset-1",
        )}
      >
        <Flag locale="ar" />
      </NextLink>
      <details className="relative">
        <summary className="flex h-10 cursor-pointer list-none items-center rounded-xl border border-secondary bg-primary px-2.5 text-fg-tertiary transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-secondary sm:px-3 [&::-webkit-details-marker]:hidden">
          <span aria-hidden="true" dir="ltr" className="inline-flex items-center gap-1.5">
            <Globe className="size-5" strokeWidth={2} />
            <span className="text-sm leading-none font-semibold">{locale.toUpperCase()}</span>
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
