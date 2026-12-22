import type { Metadata } from "next";
import Link from "@/components/i18n/link";
import { PageHero } from "@/components/layout/page-hero";
import { Suspense } from "react";
import { CatalogFilters } from "@/components/tours/catalog-filters";
import { CatalogEmptyState } from "@/components/tours/empty-state";
import { TourCard } from "@/components/tours/tour-card";
import { CardGridSkeleton } from "@/components/ui/page-skeleton";
import { cn } from "@/lib/cn";
import { createT } from "@/lib/i18n/translate";
import { pageMeta } from "@/lib/i18n/seo";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { notFound } from "next/navigation";
import { destinations } from "@/lib/site";
import {
  catalogHref,
  filterTours,
  hasActiveFilters,
  parseCatalogFilters,
} from "@/lib/tours/filters";
import { getPublishedTours } from "@/lib/tours/queries";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/ofertas-de-viajes">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = createT(lang);
  return pageMeta(lang, "/ofertas-de-viajes", {
    title: t("Ofertas de viajes: excursiones de un día desde Barcelona"),
    description: t(
      "Viajes de un día en grupo desde Barcelona con nuestra comunidad. Filtra por destino, mes, duración y precio.",
    ),
  });
}

export default async function CatalogPage({
  params,
  searchParams,
}: PageProps<"/[lang]/ofertas-de-viajes">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = createT(lang);
  return (
    <>
      <PageHero
        eyebrow={t("Excursiones")}
        title={t("Ofertas de viajes")}
        intro={t("Viajes de un día en grupo desde Barcelona, con nuestra comunidad.")}
      />
      <div className="container-site py-10 md:py-14">
        <Suspense fallback={<CardGridSkeleton />}>
          <CatalogResults searchParams={searchParams} locale={lang} />
        </Suspense>
      </div>
    </>
  );
}

async function CatalogResults({
  searchParams,
  locale,
}: {
  searchParams: PageProps<"/[lang]/ofertas-de-viajes">["searchParams"];
  locale: Locale;
}) {
  const t = createT(locale);
  const filters = parseCatalogFilters(await searchParams);
  const results = filterTours(await getPublishedTours(locale), filters);

  return (
    <>
      <nav aria-label={t("Filtrar por destino")} className="mt-8 -mx-4 overflow-x-auto px-4 pb-1">
        <ul className="flex w-max gap-2">
          {[{ label: "Todos", area: undefined }, ...destinations].map((d) => {
            const active = filters.zona === d.area;
            return (
              <li key={d.label}>
                <Link
                  href={catalogHref({ ...filters, zona: d.area })}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex h-9 items-center rounded-full px-3.5 text-sm font-medium whitespace-nowrap ring-1 transition-colors ring-inset",
                    active
                      ? "bg-bg-primary-solid text-white ring-transparent"
                      : "bg-bg-primary text-fg-tertiary ring-border-secondary hover:bg-bg-secondary hover:text-fg-primary",
                  )}
                >
                  {t(d.label)}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="mt-6 grid gap-8 lg:grid-cols-[280px_1fr]">
        <aside>
          <CatalogFilters filters={filters} locale={locale} />
        </aside>
        <section aria-labelledby="results-heading">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <h2
              id="results-heading"
              className="text-lg font-semibold text-fg-primary"
              aria-live="polite"
            >
              {results.length === 1
                ? t("1 excursión")
                : t("{n} excursiones", { n: results.length })}
              {hasActiveFilters(filters) && ` ${t("con estos filtros")}`}
            </h2>
            <nav aria-label={t("Ordenar")} className="flex items-center gap-2 text-sm">
              <span className="text-fg-tertiary">{t("Ordenar:")}</span>
              <span className="inline-flex overflow-hidden rounded-lg shadow-xs ring-1 ring-border-primary ring-inset">
                {(
                  [
                    ["salida", "Próxima salida"],
                    ["precio", "Precio"],
                  ] as const
                ).map(([value, label]) => (
                  <Link
                    key={value}
                    href={catalogHref({ ...filters, orden: value })}
                    aria-current={filters.orden === value ? "true" : undefined}
                    className={cn(
                      "px-4 py-2 font-semibold transition-colors not-last:border-e not-last:border-primary",
                      filters.orden === value
                        ? "bg-bg-secondary text-fg-secondary_hover"
                        : "bg-bg-primary text-fg-secondary hover:bg-bg-primary_hover",
                    )}
                  >
                    {t(label)}
                  </Link>
                ))}
              </span>
            </nav>
          </div>
          {results.length === 0 ? (
            <CatalogEmptyState locale={locale} />
          ) : (
            <ul className="grid gap-x-6 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">
              {results.map(({ tour, match }, i) => (
                <li key={tour.slug} className="flex">
                  <TourCard tour={tour} departure={match} priority={i < 2} locale={locale} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
