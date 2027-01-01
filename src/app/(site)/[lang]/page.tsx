import { DeparturesTitle } from "@/components/home/departures-title";
import type { Metadata } from "next";
import { DeparturesTable, HowItWorks } from "@/components/home/alive";
import {
  AnnouncementBar,
  DestinationStrip,
  findNextTrip,
  HomeFaq,
  LandingHero,
  minPriceCents,
  WhyBinatna,
} from "@/components/home/landing";
import { ContactSection } from "@/components/home/sections";
import { Testimonials } from "@/components/home/testimonials";
import { FamilySection } from "@/components/home/family";
import { isGoogleReview, ratingSummary, uniqueReviews } from "@/lib/content/reviews";
import { getApprovedReviews, getPublishedFaqs } from "@/lib/content/queries";
import { createT } from "@/lib/i18n/translate";
import { pageMeta } from "@/lib/i18n/seo";
import { JsonLd } from "@/components/seo/json-ld";
import { organizationJsonLd, websiteJsonLd } from "@/lib/seo/json-ld";
import { isLocale } from "@/lib/i18n/config";
import { notFound } from "next/navigation";
import { destinations } from "@/lib/site";
import { getSiteSettings } from "@/lib/settings";
import { getSiteContent } from "@/lib/site-content";
import { library, slotPhoto } from "@/lib/photos/library";
import { TourCard } from "@/components/tours/tour-card";
import { getPublishedTours } from "@/lib/tours/queries";

/**
 * Home hero background: Binatna's own clip (IMG_7394, Costa Brava),
 * self-hosted in public/video. Phones get the vertical cut; desktop a
 * landscape crop of the same shot.
 */
/** Home hero photo. Change it here only (owner plan 2026-12-09: a photo, not a video). */
const HERO_IMAGE = {
  desktop: library.heroVideo.poster,
  mobile: library.heroVideo.mobile.poster,
};

/** Owner's hero photo from Admin > Ajustes, served through the image optimizer (sized per screen). */
const optimized = (url: string) => ({
  desktop: `/_next/image?url=${encodeURIComponent(url)}&w=1920&q=75`,
  mobile: `/_next/image?url=${encodeURIComponent(url)}&w=828&q=75`,
});

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = createT(lang);
  const { home } = await getSiteContent();
  return pageMeta(lang, "/", {
    title: t(home.seoTitle),
    description: t(home.seoDescription),
  });
}

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang: locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = createT(locale);
  const [tours, faqs, reviews, site, { home }] = await Promise.all([
    getPublishedTours(locale),
    getPublishedFaqs(locale).catch(() => []),
    getApprovedReviews().catch(() => []),
    getSiteSettings(),
    getSiteContent(),
  ]);
  // Every home photo comes from the curated library and is used only here,
  // so none repeats a tour card or another page.
  const areaPhotos = Object.fromEntries(
    destinations.map((d) => [d.area, slotPhoto(`strip-${d.area}`, locale)]),
  );
  const next = findNextTrip(tours);
  // Trips you can still book come first (soonest open date), then trips
  // whose dates are all full, then trips we already did (owner, 2026-12-25).
  const firstTime = (x: (typeof tours)[number], bookable: boolean) => {
    const d = x.departures.find((d) => !bookable || (d.status === "open" && d.seatsLeft > 0));
    return d ? Date.parse(d.startsAt) : Infinity;
  };
  const bySoonest = [...tours].sort(
    (a, b) => firstTime(a, true) - firstTime(b, true) || firstTime(a, false) - firstTime(b, false),
  );
  // Upcoming trips (with a departure) on top; trips we already did below,
  // programme + price only (owner, 2026-12-13).
  const upcoming = bySoonest.filter((x) => x.departures.length > 0);
  const pastTrips = bySoonest.filter((x) => x.departures.length === 0);

  return (
    <>
      <JsonLd data={[organizationJsonLd(site), websiteJsonLd(locale)]} />
      <AnnouncementBar next={next} locale={locale} />
      <LandingHero
        locale={locale}
        next={next}
        fromCents={minPriceCents(tours)}
        title={home.heroTitle}
        lead={home.heroLead}
        image={site.heroImage ? optimized(site.heroImage) : HERO_IMAGE}
      />

      <section
        id="excursiones"
        aria-labelledby="tours-heading"
        className="container-site scroll-mt-20 pt-6 pb-16 md:pt-8 md:pb-24"
      >
        <DeparturesTitle
          id="tours-heading"
          title={t("Próximas salidas")}
          eyebrow={t("Salidas en grupo")}
          from="Barcelona"
          to={[
            ...new Set(upcoming.map((x) => x.area).filter((a): a is string => !!a)),
            t("Tus destinos"),
          ]}
        />
        {upcoming.length === 0 ? (
          <div className="rounded-xl bg-secondary px-6 py-12 text-center ring-1 ring-secondary ring-inset">
            <h3 className="text-lg font-semibold text-primary">
              {t("Estamos preparando nuevas salidas")}
            </h3>
            <p className="mt-2 text-tertiary">
              {t("Vuelve pronto para descubrir nuestros próximos viajes.")}
            </p>
          </div>
        ) : (
          <ul className="grid gap-x-6 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">
            {upcoming.map((tour, index) => (
              <li key={tour.slug} className="flex">
                <TourCard tour={tour} priority={index < 2} locale={locale} />
              </li>
            ))}
          </ul>
        )}
      </section>

      {pastTrips.length > 0 && (
        <section
          id="viajes-realizados"
          aria-labelledby="past-heading"
          className="scroll-mt-20 bg-secondary py-16 md:py-24"
        >
          <div className="container-site">
            <div className="mb-10 max-w-2xl">
              <p className="text-sm font-semibold tracking-[0.14em] text-brand-secondary uppercase">
                {t("Nuestra historia")}
              </p>
              <h2
                id="past-heading"
                className="mt-2 text-display-sm font-semibold tracking-tight text-primary md:text-display-md"
              >
                {t("Viajes que ya hicimos")}
              </h2>
              <p className="mt-3 text-lg text-tertiary">
                {t(
                  "Algunos de los viajes que hemos hecho con nuestra comunidad. Mira el programa y el precio de cada uno.",
                )}
              </p>
            </div>
            <ul className="grid gap-x-6 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">
              {pastTrips.map((tour) => (
                <li key={tour.slug} className="flex">
                  <TourCard tour={tour} locale={locale} />
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <FamilySection
        stats={site.stats}
        whatsappHref={site.whatsappHref}
        instagramHref={site.socials.instagram}
        locale={locale}
      />
      <WhyBinatna
        photo={slotPhoto("home-why", locale)}
        title={home.whyTitle}
        reasons={home.reasons}
        locale={locale}
      />
      <Testimonials
        reviews={uniqueReviews(reviews.filter(isGoogleReview))}
        reviewUrl={site.reviewUrl}
        summary={site.googleRating ?? ratingSummary(reviews.filter(isGoogleReview))}
        locale={locale}
      />
      <HowItWorks title={home.stepsTitle} steps={home.steps} locale={locale} />
      <DeparturesTable tours={tours} locale={locale} />
      <DestinationStrip photos={areaPhotos} locale={locale} />
      <HomeFaq faqs={faqs.slice(0, 6)} whatsappHref={site.whatsappHref} locale={locale} />
      <ContactSection
        phoneHref={site.phoneHref}
        phoneDisplay={site.phoneDisplay}
        whatsappHref={site.whatsappHref}
        meetingPoint={site.meetingPoint}
        locale={locale}
      />
    </>
  );
}
