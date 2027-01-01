import type { Metadata } from "next";
import { ArrowRight, Check, CreditCard, History, Info, Mail, X } from "lucide-react";
import Image from "next/image";
import Link from "@/components/i18n/link";
import { notFound } from "next/navigation";
import { PageSkeleton } from "@/components/ui/page-skeleton";
import { Suspense } from "react";
import { DeparturePicker } from "@/components/booking/departure-picker";
import { TrackOnMount } from "@/components/tracking/tracking";
import { RichText } from "@/components/content/rich-text";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumbJsonLd, faqJsonLd, tourJsonLd } from "@/lib/seo/json-ld";
import { PhotoCards } from "@/components/tours/photo-cards";
import { TourHero, loraVariable, serif } from "@/components/tours/tour-hero";
import { TripRoute } from "@/components/tours/trip-route";
import { TripFacts } from "@/components/tours/trip-facts";
import { Testimonials } from "@/components/home/testimonials";
import {
  isGoogleReview,
  ratingSummary,
  tripReviewsFirst,
  uniqueReviews,
} from "@/lib/content/reviews";
import { getSiteSettings } from "@/lib/settings";
import { PAYMENT_METHODS } from "@/lib/brand-assets";
import { Reveal } from "@/components/motion/reveal";
import { getApprovedReviews } from "@/lib/content/queries";
import { TourCard } from "@/components/tours/tour-card";
import { Accordion } from "@/components/ui/accordion";
import { ButtonLink } from "@/components/ui/button";
import { site } from "@/lib/site";
import { departureCities } from "@/lib/booking/pickup";
import { createT } from "@/lib/i18n/translate";
import { pageMeta } from "@/lib/i18n/seo";
import { isLocale, localizePath, type Locale } from "@/lib/i18n/config";
import { formatDateList, formatDateLong, formatPrice, formatTime } from "@/lib/tours/format";
import { getLiveDepartures } from "@/lib/booking/queries";
import { getPublishedTours, getTourBySlug, getTourSlugs, relatedTours } from "@/lib/tours/queries";
import type { TourDetail } from "@/lib/tours/types";

// Cache Components needs at least one param at build time; "_" renders the
// 404 page when there are no published tours yet (fresh database).
const NONE = "_";

export async function generateStaticParams() {
  const slugs = await getTourSlugs();
  return (slugs.length ? slugs : [NONE]).map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/excursiones/[slug]">): Promise<Metadata> {
  const { slug, lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = createT(lang);
  const tour = await getTourBySlug(slug, lang);
  if (!tour) notFound(); // before streaming starts, so unknown slugs get a real 404 status
  return pageMeta(lang, `/excursiones/${tour.slug}`, {
    title: tour.seoTitle ?? tour.title,
    description:
      tour.seoDescription ??
      (tour.area
        ? t("{title}. Excursión de un día en grupo desde Barcelona a {area}.", {
            title: tour.title,
            area: tour.area,
          })
        : t("{title}. Excursión de un día en grupo desde Barcelona.", { title: tour.title })),
    image: tour.image,
  });
}

/**
 * `params` is read inside Suspense: when a cache tag used by the layout is
 * invalidated, Next re-prerenders the route shell with fallback params, and
 * awaiting them outside a boundary fails that render (500 on every slug).
 */
export default function TourPage({ params }: PageProps<"/[lang]/excursiones/[slug]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <TourPageBody params={params} />
    </Suspense>
  );
}

async function TourPageBody({
  params,
}: {
  params: PageProps<"/[lang]/excursiones/[slug]">["params"];
}) {
  const { slug, lang: locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = createT(locale);
  const tour = await getTourBySlug(slug, locale);
  if (!tour) notFound();
  const [published, reviews, settings] = await Promise.all([
    getPublishedTours(locale),
    getApprovedReviews().catch(() => []),
    getSiteSettings(),
  ]);
  const googleReviews = reviews.filter(isGoogleReview);
  const related = relatedTours(published, tour);
  const next = tour.departures.find((d) => d.status === "open") ?? null;
  // A trip with no upcoming departure is shown as a past trip: programme and
  // price only, no booking or contact buttons (owner, 2026-12-13).
  const past = tour.departures.length === 0;
  // Owner 2026-12-28: only a trip with two or more open dates moves the date
  // choice below the programme on phones; one-date trips keep their layout.
  const manyDates =
    tour.departures.filter((d) => d.status === "open" && d.seatsLeft > 0).length > 1;
  const cities = departureCities({
    pickupPoints: tour.pickupPoints,
    meetingPoint: tour.meetingPoint,
    mapUrl: tour.mapUrl,
    fallbackPoint: site.meetingPoint,
    fallbackMapUrl: site.meetingPointMapHref,
  });
  // The cover is the hero photo; the rest become the "Qué vas a vivir" cards.
  const cover = tour.image ?? tour.images[0];
  const photos = tour.images.filter((img) => img.url !== cover?.url);

  return (
    <article data-past-trip={past ? "" : undefined}>
      <TrackOnMount
        name="ViewContent"
        items={[
          {
            id: tour.slug,
            name: tour.title,
            priceCents: next?.priceCents ?? tour.priceFromCents ?? 0,
            quantity: 1,
          },
        ]}
      />
      <JsonLd
        data={[
          tourJsonLd(tour, locale),
          breadcrumbJsonLd([
            { name: t("Inicio"), path: localizePath("/", locale) },
            { name: t("Ofertas de viajes"), path: localizePath("/ofertas-de-viajes", locale) },
            { name: tour.title, path: localizePath(`/excursiones/${tour.slug}`, locale) },
          ]),
          ...(faqJsonLd(tour.faqs) ? [faqJsonLd(tour.faqs)!] : []),
        ]}
      />
      <TourHero tour={tour} locale={locale} />

      <div className={`${loraVariable} container-detail`}>
        <TripFacts tour={tour} locale={locale} />
        <div className="grid grid-cols-1 gap-x-12 lg:grid-cols-[minmax(0,1fr)_380px]">
          {photos.length > 0 && (
            <section
              aria-labelledby="vivir-heading"
              className={`${manyDates ? "order-1 lg:order-none" : ""} min-w-0 pt-12 pb-4 md:pt-[72px] lg:col-start-1 lg:row-start-1`}
            >
              <p className="text-[13px] font-bold tracking-[0.14em] text-[#0072A8] uppercase">
                {t("Qué vas a vivir")}
              </p>
              <h2
                id="vivir-heading"
                className={`${serif} mt-2 text-[clamp(28px,4vw,40px)] leading-[1.15] font-bold text-blue`}
              >
                {tour.area ? t("Así es {area}", { area: tour.area }) : t("Lo más destacado")}
              </h2>
              <div className="mt-7">
                <PhotoCards images={photos} title={tour.title} />
              </div>
            </section>
          )}

          <aside
            id="reservar"
            aria-label={t("Reserva")}
            className={`${manyDates ? "order-3 lg:order-none" : ""} mt-10 min-w-0 scroll-mt-24 lg:sticky lg:top-28 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-[72px] lg:self-start`}
          >
            {past ? (
              <PastTripPanel tour={tour} locale={locale} />
            ) : (
              <BookingPanel tour={tour} locale={locale} />
            )}
          </aside>

          {/* Two or more dates: on phones the full programme comes first, then the
              date choice, then the rest (display:contents lets the grid reorder them). */}
          <div
            className={
              manyDates
                ? "contents divide-y divide-secondary lg:col-start-1 lg:row-start-2 lg:block lg:min-w-0 lg:pt-4 [&>*]:order-4 lg:[&>*]:order-none"
                : "min-w-0 divide-y divide-secondary pt-4 lg:col-start-1 lg:row-start-2"
            }
          >
            <Section
              title={t("Programa del viaje")}
              className={manyDates ? "!order-2 lg:!order-none" : ""}
            >
              <TripRoute
                stops={tour.itinerary}
                fallback={tour.area ?? tour.title}
                departures={cities.map((c) => ({
                  names: [c.city, t(c.city)],
                  stops: c.stops.map((s) => ({ place: t(s.place), mapUrl: s.mapUrl })),
                }))}
              />
            </Section>

            {tour.description && tour.description.content.length > 0 && (
              <Section title={t("Sobre el destino")}>
                <RichText doc={tour.description} />
              </Section>
            )}

            {tour.highlights.length > 0 && (
              <Section title={t("Lo más destacado")}>
                <List items={tour.highlights} kind="yes" columns />
              </Section>
            )}

            <section
              aria-label={t("Incluye, punto de encuentro y antes de reservar")}
              className="py-8"
            >
              <Reveal>
                <div className={`grid gap-4 ${past ? "md:grid-cols-2" : "md:grid-cols-3"}`}>
                  <InfoCard title={t("Qué incluye")}>
                    {tour.inclusions.length > 0 ? (
                      <ul className="space-y-2 text-sm text-tertiary">
                        {tour.inclusions.slice(0, 6).map((item) => (
                          <li key={item} className="flex gap-2">
                            <Check
                              aria-hidden
                              className="mt-0.5 size-4 shrink-0 text-fg-success-primary"
                            />
                            {item}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm text-tertiary">{t("Autocar y guía incluidos.")}</p>
                    )}
                  </InfoCard>
                  <InfoCard title={t("Punto de encuentro")} tinted>
                    {/* Each spot opens its own Maps pin (owner 2026-12-21, 2026-12-23). */}
                    <ul className="space-y-3 text-sm">
                      {cities.map((c) => (
                        <li key={c.city}>
                          <p className="font-semibold text-primary">
                            {t(c.city)}
                            {(c.time ?? (next ? formatTime(next.startsAt, locale) : null)) && (
                              <span className="font-medium text-tertiary">
                                {" "}
                                · {c.time ?? formatTime(next!.startsAt, locale)}
                              </span>
                            )}
                          </p>
                          <ul className="mt-1 space-y-1">
                            {c.stops.map((s) => (
                              <li
                                key={s.mapUrl + s.place}
                                className="flex items-start gap-2 text-secondary"
                              >
                                <span
                                  aria-hidden
                                  className="mt-[0.5em] size-1.5 shrink-0 rounded-full bg-brand-solid"
                                />
                                <a
                                  href={s.mapUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="underline decoration-dotted underline-offset-2 hover:text-brand-secondary"
                                >
                                  {t(s.place)}
                                </a>
                              </li>
                            ))}
                          </ul>
                        </li>
                      ))}
                    </ul>
                  </InfoCard>
                  {!past && (
                    <InfoCard title={t("Antes de reservar")}>
                      <p className="mb-3 text-sm text-secondary">
                        <strong className="font-semibold text-primary">
                          {t("Cancelación gratuita hasta 14 días antes del viaje.")}
                        </strong>{" "}
                        {t("Después, no podemos devolverte el dinero.")}
                      </p>
                      <ul className="space-y-2 text-sm font-medium text-primary">
                        {[
                          [t("Política de cancelación"), "/politica-de-devoluciones"],
                          [t("Preguntas frecuentes"), "/preguntas-frecuentes"],
                          [t("¿Dudas? Escríbenos"), "/contactanos"],
                        ].map(([label, href]) => (
                          <li key={href}>
                            <Link
                              href={href}
                              className="group flex items-center justify-between rounded-lg px-2 py-1.5 ring-1 ring-secondary ring-inset transition hover:bg-secondary"
                            >
                              {label}
                              <ArrowRight
                                aria-hidden
                                className="size-4 text-brand-secondary transition-transform group-hover:translate-x-0.5 motion-reduce:transform-none"
                              />
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </InfoCard>
                  )}
                </div>
              </Reveal>
            </section>

            {tour.exclusions.length > 0 && (
              <Section title={t("No incluye")}>
                <List items={tour.exclusions} kind="no" />
              </Section>
            )}

            {tour.packingList.length > 0 && (
              <Section title={t("Qué llevar")}>
                <List items={tour.packingList} kind="dot" />
              </Section>
            )}

            {tour.faqs.length > 0 && (
              <Section title={t("Preguntas frecuentes")}>
                <Accordion
                  items={tour.faqs.map((f, i) => ({
                    id: String(i),
                    title: f.question,
                    content: f.answer,
                  }))}
                />
              </Section>
            )}
          </div>
        </div>
      </div>

      <Testimonials
        reviews={uniqueReviews(tripReviewsFirst(googleReviews, tour.id))}
        summary={settings.googleRating ?? ratingSummary(googleReviews)}
        reviewUrl={settings.reviewUrl}
        locale={locale}
      />

      {related.length > 0 && (
        <section
          aria-labelledby="related-heading"
          className="container-detail mt-16 border-t border-secondary py-16"
        >
          <h2
            id="related-heading"
            className="text-2xl font-semibold tracking-tight text-primary md:text-3xl"
          >
            {t("Otras excursiones")}
          </h2>
          <ul className="mt-8 grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((r) => (
              <li key={r.slug} className="flex">
                <TourCard tour={r} locale={locale} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {!past && <MobileBookingBar tour={tour} locale={locale} />}
    </article>
  );
}

function Section({
  title,
  children,
  className = "",
}: {
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`py-8 ${className}`}>
      <h2 className="mb-5 text-xl font-semibold text-primary">{title}</h2>
      {children}
    </section>
  );
}

function InfoCard({
  title,
  tinted = false,
  children,
}: {
  title: string;
  tinted?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      data-reveal
      className={
        "rounded-2xl p-5 shadow-xs ring-1 ring-secondary ring-inset transition-shadow duration-200 hover:shadow-md " +
        (tinted ? "bg-brand-primary" : "bg-primary")
      }
    >
      <h3 className="mb-3 text-md font-semibold text-primary">{title}</h3>
      {children}
    </div>
  );
}

function List({
  items,
  kind,
  columns = false,
}: {
  items: string[];
  kind: "yes" | "no" | "dot";
  columns?: boolean;
}) {
  return (
    <ul className={columns ? "grid gap-3 text-tertiary sm:grid-cols-2" : "space-y-3 text-tertiary"}>
      {items.map((item) => (
        <li key={item} className="flex gap-3">
          {kind === "yes" && (
            <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-success-secondary text-fg-success-primary">
              <Check aria-hidden size={14} strokeWidth={3} />
            </span>
          )}
          {kind === "no" && (
            <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-error-secondary text-fg-error-primary">
              <X aria-hidden size={14} strokeWidth={3} />
            </span>
          )}
          {kind === "dot" && (
            <span aria-hidden className="mt-2.5 size-1.5 shrink-0 rounded-full bg-fg-quaternary" />
          )}
          {item}
        </li>
      ))}
    </ul>
  );
}

/**
 * Mobile only, as in the v2 mock: the price in Lora with the next date under
 * it and a mint "Reservar plaza" pill that jumps to the dates.
 */
function MobileBookingBar({ tour, locale }: { tour: TourDetail; locale: Locale }) {
  const t = createT(locale);
  const next = tour.departures.find((d) => d.status === "open") ?? null;
  const openDates = tour.departures.filter((d) => d.status === "open" && d.seatsLeft > 0);
  const price = next?.priceCents ?? tour.priceFromCents;
  return (
    <div
      data-sticky-cta="lg"
      className="sticky bottom-0 z-30 mt-8 bg-white shadow-[0_-6px_24px_rgba(4,34,75,0.15)] lg:hidden"
    >
      {tour.priceNote && (
        <p className="border-b border-[#F5C451] bg-[#FFF4D6] py-1.5 text-[12px] leading-snug font-medium text-[#6B4A00]">
          <span className="container-detail block">{tour.priceNote}</span>
        </p>
      )}
      <div className="container-detail flex items-center justify-between gap-3 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))]">
        {price !== null ? (
          <p className="min-w-0">
            <b className={`${serif} block text-[24px] leading-none font-bold text-blue`}>
              {formatPrice(price, locale)}
            </b>
            <small className="block truncate text-[12px] leading-tight text-[#545E67] first-letter:uppercase">
              {openDates.length > 1
                ? formatDateList(
                    openDates.map((d) => d.startsAt),
                    locale,
                  )
                : next
                  ? formatDateLong(next.startsAt, locale)
                  : t("por persona")}
            </small>
          </p>
        ) : (
          <p className="text-sm text-tertiary">{t("Nuevas fechas próximamente")}</p>
        )}
        {next && (
          <ButtonLink
            href="#reservar"
            size="md"
            shape="pill"
            className="min-h-12 shrink-0 bg-mint px-5 font-bold text-navy hover:bg-mint-dark"
          >
            {t("Reservar plaza")}
          </ButtonLink>
        )}
      </div>
    </div>
  );
}

/** Extra cost paid on the day (e.g. the Núria rack railway), shown next to the price. */
function PriceNote({ text, className = "" }: { text: string; className?: string }) {
  return (
    <p
      className={
        "flex gap-2 rounded-xl bg-[#FFF4D6] px-3 py-2.5 text-sm font-medium text-[#6B4A00] ring-1 ring-[#F5C451] ring-inset " +
        className
      }
    >
      <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
      <span>{text}</span>
    </p>
  );
}

/** Past trip (no upcoming departure): price and a note, no booking or contact. */
function PastTripPanel({ tour, locale }: { tour: TourDetail; locale: Locale }) {
  const t = createT(locale);
  return (
    <div className="overflow-hidden rounded-2xl bg-primary shadow-lg ring-1 ring-secondary ring-inset">
      <p className="flex items-center gap-2 bg-navy px-6 py-3 text-sm font-semibold text-white">
        <History aria-hidden className="size-4 text-mint" />
        {t("Viaje ya realizado")}
      </p>
      <div className="p-6">
        {tour.priceFromCents !== null && (
          <p>
            <span className="text-display-xs font-semibold text-primary">
              {formatPrice(tour.priceFromCents, locale)}
            </span>
            <span className="text-sm text-tertiary"> / {t("persona")}</span>
          </p>
        )}
        {tour.priceNote && <PriceNote text={tour.priceNote} className="mt-3" />}
        <p className="mt-4 text-sm leading-relaxed text-tertiary">
          {t(
            "Este viaje ya lo hicimos con nuestra comunidad. Aquí tienes el programa y el precio.",
          )}
        </p>
        <Link
          href="/#excursiones"
          className="mt-5 flex items-center justify-between rounded-xl bg-brand-solid px-4 py-3 text-sm font-semibold text-white transition hover:bg-brand-solid_hover"
        >
          {t("Ver próximos viajes")}
          <ArrowRight aria-hidden className="size-4" />
        </Link>
      </div>
    </div>
  );
}

function BookingPanel({ tour, locale }: { tour: TourDetail; locale: Locale }) {
  const t = createT(locale);
  const price = tour.departures.find((d) => d.status === "open")?.priceCents ?? tour.priceFromCents;
  return (
    <div className="rounded-2xl bg-primary p-6 shadow-lg ring-1 ring-secondary ring-inset">
      {price !== null && (
        <p>
          <span className="text-display-xs font-semibold text-primary">
            {formatPrice(price, locale)}
          </span>
          <span className="text-sm text-tertiary"> / {t("persona")}</span>
        </p>
      )}
      {tour.priceNote && <PriceNote text={tour.priceNote} className="mt-3" />}
      {/* Seats are read live per request; the cached list shows meanwhile. */}
      <Suspense fallback={<CachedDates tour={tour} locale={locale} />}>
        <LiveAvailability tour={tour} locale={locale} />
      </Suspense>
      <ul className="mt-6 space-y-2 border-t border-secondary pt-5 text-sm text-tertiary">
        <li className="flex items-center gap-2">
          <CreditCard aria-hidden className="size-4 text-fg-quaternary" />
          {t("Pago seguro con tarjeta")}
        </li>
        <li className="flex items-center gap-2">
          <Mail aria-hidden className="size-4 text-fg-quaternary" />
          {t("Confirmación por email")}
        </li>
      </ul>
      <div className="mt-5 border-t border-secondary pt-5">
        <ul className="flex flex-wrap items-center gap-2" aria-label={t("Tarjetas aceptadas")}>
          {PAYMENT_METHODS.map((m) => (
            <li key={m.name}>
              <Image
                src={m.src}
                alt={m.name}
                width={72}
                height={45}
                className="h-6 w-auto rounded ring-1 ring-secondary ring-inset"
              />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

async function LiveAvailability({ tour, locale }: { tour: TourDetail; locale: Locale }) {
  const departures = (await getLiveDepartures(tour.slug)).slice(0, 8);
  if (departures.length === 0) return <NoDates soldOut={false} locale={locale} />;
  return (
    <DeparturePicker
      departures={departures}
      tour={{ slug: tour.slug, title: tour.title }}
      allowCart={tour.pickupPoints.length < 2}
    />
  );
}

function CachedDates({ tour, locale }: { tour: TourDetail; locale: Locale }) {
  if (tour.departures.length === 0) return <NoDates soldOut={false} locale={locale} />;
  return (
    <ul className="mt-4 divide-y divide-secondary text-sm" aria-busy="true">
      {tour.departures.slice(0, 8).map((d) => (
        <li key={d.id} className="py-3 first-letter:uppercase">
          {formatDateLong(d.startsAt, locale)}
        </li>
      ))}
    </ul>
  );
}

function NoDates({ soldOut, locale }: { soldOut: boolean; locale: Locale }) {
  const t = createT(locale);
  return (
    <div className="mt-4">
      <p className="text-tertiary">
        {soldOut
          ? t("Todas las fechas publicadas están completas.")
          : t("Estamos preparando nuevas fechas para esta excursión.")}
      </p>
      <div className="mt-3 flex flex-col gap-2">
        <Link
          href="/ofertas-de-viajes"
          className="text-center font-semibold underline underline-offset-2"
        >
          {t("Ver otras excursiones")}
        </Link>
      </div>
    </div>
  );
}
