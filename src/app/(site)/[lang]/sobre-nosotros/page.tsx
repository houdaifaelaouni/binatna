import type { Metadata } from "next";
import { BadgeEuro, Clock, Compass, HeartHandshake, MapPinned, MessageCircle } from "lucide-react";
import Image from "next/image";
import { PhotoCredit } from "@/components/ui/photo-credit";
import { destinationPhotos, library, localizePhotoAlt, slotPhoto } from "@/lib/photos/library";
import { destinations } from "@/lib/site";
import { catalogHref } from "@/lib/tours/filters";
import { Suspense } from "react";
import { PhotoGallery, type GalleryPhoto } from "@/components/home/photo-gallery";
import { SectionHeader } from "@/components/home/sections";
import { JsonLd } from "@/components/seo/json-ld";
import { ButtonLink } from "@/components/ui/button";
import { HeroIntro, Reveal } from "@/components/motion/reveal";
import { PageSkeleton } from "@/components/ui/page-skeleton";
import { getPageBySlug } from "@/lib/content/queries";
import { breadcrumbJsonLd } from "@/lib/seo/json-ld";
import { getPublishedTours } from "@/lib/tours/queries";
import { createT } from "@/lib/i18n/translate";
import { pageMeta } from "@/lib/i18n/seo";
import { isLocale, localizePath } from "@/lib/i18n/config";
import { notFound } from "next/navigation";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/sobre-nosotros">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = createT(lang);
  const page = await getPageBySlug("sobre-nosotros", lang);
  return pageMeta(lang, "/sobre-nosotros", {
    title: page?.seoTitle ?? t("Sobre nosotros"),
    description:
      page?.seoDescription ??
      t(
        "Binatna: viajes de un día desde Barcelona para nuestra comunidad. Hablamos tu idioma, viajamos juntos y cuidamos cada detalle.",
      ),
  });
}

export default function AboutPage({ params }: PageProps<"/[lang]/sobre-nosotros">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AboutBody params={params} />
    </Suspense>
  );
}

async function AboutBody({ params }: { params: PageProps<"/[lang]/sobre-nosotros">["params"] }) {
  const { lang: locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = createT(locale);
  const tours = await getPublishedTours(locale);
  // Library photo used only on this page (none repeats the home or a tour).
  const hero = slotPhoto("about-1", locale);
  const gallery: GalleryPhoto[] = library.aboutGallery.flatMap((p) => {
    const tour = tours.find(
      (x) => destinationPhotos(x.areaSlug, x.slug) === destinationPhotos(p.area),
    );
    const label = destinations.find((d) => d.area === p.area)?.label;
    return [
      {
        url: p.url,
        alt: localizePhotoAlt(p.alt, locale),
        title: tour?.title ?? (label ? t(label) : p.alt),
        area: tour?.area ?? null,
        href: tour ? `/excursiones/${tour.slug}` : catalogHref({ zona: p.area }),
        credit: p.credit,
      },
    ];
  });

  const strengths = [
    {
      icon: MapPinned,
      title: t("Expertos en viajes en grupo"),
      body: t(
        "Llevamos años organizando excursiones en grupo y conocemos cada destino: los mejores rincones, los tiempos y los detalles que marcan la diferencia.",
      ),
    },
    {
      icon: BadgeEuro,
      title: t("El mejor precio"),
      body: t(
        "Transporte, guía y organización por un precio justo. Viajar bien no tiene por qué ser caro.",
      ),
    },
    {
      icon: Compass,
      title: t("Tu guía, siempre cerca"),
      body: t(
        "Te acompaña durante la excursión y te explica cada lugar. En los ratos de tiempo libre puedes explorar a tu aire o quedarte con el guía, como prefieras. Cualquier pregunta o imprevisto, está ahí para ayudarte.",
      ),
    },
    {
      icon: Clock,
      title: t("Puntualidad"),
      body: t(
        "Salimos a la hora y volvemos a la hora, porque respetamos tu tiempo. Solo algún imprevisto ajeno a nosotros, como un atasco o un incidente en la carretera, puede causar un pequeño retraso.",
      ),
    },
    {
      icon: MessageCircle,
      title: t("Siempre a un mensaje"),
      body: t(
        "¿Dudas antes de reservar o durante el viaje? Escríbenos por WhatsApp y te lo explicamos todo, con calma.",
      ),
    },
    {
      icon: HeartHandshake,
      title: t("Somos familia"),
      body: t("Para nosotros no eres un cliente: eres parte de la familia Binatna."),
    },
  ];
  const steps = [
    t("Eliges tu excursión y reservas online."),
    t("Recibes tu billete por email al momento."),
    t("El día antes te enviamos el horario, el programa y el punto de encuentro."),
    t("Nos vemos en el punto de encuentro, ¡y a disfrutar!"),
  ];

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: t("Inicio"), path: localizePath("/", locale) },
          { name: t("Sobre nosotros"), path: localizePath("/sobre-nosotros", locale) },
        ])}
      />

      <header className="bg-bg-secondary">
        <div className="container-site grid items-center gap-8 py-10 md:py-14 lg:grid-cols-[1fr_1fr] lg:gap-14">
          <HeroIntro>
            <p
              data-intro
              className="text-[13px] font-semibold tracking-[0.12em] text-fg-brand-secondary uppercase"
            >
              {t("Sobre nosotros")}
            </p>
            <h1
              data-intro
              className="mt-3 text-[2.125rem] leading-[1.1] font-semibold tracking-[-0.035em] text-fg-primary md:text-5xl"
            >
              {t("Tu escapada de un día, desde Barcelona")}
            </h1>
            <span data-intro aria-hidden className="mt-5 block h-1 w-14 rounded-full bg-yellow" />
            <p data-intro className="mt-5 max-w-xl text-lg leading-relaxed text-fg-tertiary">
              {t(
                "Binatna es una familia que viaja junta. Organizamos viajes de un día desde Barcelona para nuestra comunidad, que comparte idioma, cultura y ganas de descubrir. Salimos por la mañana, pasamos el día juntos y volvemos por la noche. Tú solo tienes que disfrutar.",
              )}
            </p>
          </HeroIntro>
          {hero && (
            <div className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-brand-primary ring-1 ring-border-secondary ring-inset lg:aspect-[4/3] lg:rounded-3xl">
              <Image
                src={hero.url}
                alt={hero.alt}
                fill
                priority
                sizes="(min-width: 1128px) 560px, 100vw"
                className="object-cover"
              />
              <PhotoCredit credit={hero.credit} />
            </div>
          )}
        </div>
      </header>

      <section aria-labelledby="diferentes-heading" className="py-12 md:py-20">
        <div className="container-site">
          <h2
            id="diferentes-heading"
            className="text-[1.75rem] leading-[1.15] font-semibold tracking-[-0.03em] text-fg-primary md:text-[2.25rem]"
          >
            {t("Lo que nos hace diferentes")}
          </h2>
          <Reveal>
            <ul className="mt-8 grid gap-4 md:grid-cols-2 md:gap-5 lg:grid-cols-3">
              {strengths.map(({ icon: Icon, title, body }) => (
                <li
                  key={title}
                  data-reveal
                  className="rounded-2xl bg-bg-primary p-5 ring-1 ring-border-secondary ring-inset md:p-6"
                >
                  <div className="flex items-center gap-3 md:flex-col md:items-start md:gap-4">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-yellow md:size-11">
                      <Icon aria-hidden className="size-5" />
                    </span>
                    <h3 className="text-lg font-semibold tracking-tight text-fg-primary">{title}</h3>
                  </div>
                  <p className="mt-2 leading-relaxed text-fg-tertiary">{body}</p>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

      <section aria-labelledby="como-heading" className="bg-bg-secondary py-12 md:py-20">
        <div className="container-site">
          <h2
            id="como-heading"
            className="text-[1.75rem] leading-[1.15] font-semibold tracking-[-0.03em] text-fg-primary md:text-[2.25rem]"
          >
            {t("Cómo funciona")}
          </h2>
          <Reveal>
            <ol className="mt-8 grid gap-4 md:grid-cols-2 md:gap-5 lg:grid-cols-4">
              {steps.map((step, i) => (
                <li
                  key={step}
                  data-reveal
                  className="flex items-start gap-4 rounded-2xl bg-bg-primary p-5 ring-1 ring-border-secondary ring-inset lg:flex-col"
                >
                  <span
                    aria-hidden
                    className="flex size-10 shrink-0 items-center justify-center rounded-full bg-yellow text-lg font-bold text-brand-600"
                  >
                    {i + 1}
                  </span>
                  <p className="pt-1.5 leading-relaxed font-medium text-fg-primary lg:pt-0">
                    <span className="sr-only">{i + 1}. </span>
                    {step}
                  </p>
                </li>
              ))}
            </ol>
          </Reveal>
        </div>
      </section>

      {gallery.length > 0 && (
        <section aria-labelledby="galeria-heading" className="py-12 md:py-20">
          <div className="container-site">
            <SectionHeader
              id="galeria-heading"
              eyebrow={t("Galería de aventuras")}
              title={t("Nuestra galería")}
            />
          </div>
          <PhotoGallery photos={gallery} />
        </section>
      )}

      <section aria-labelledby="cta-heading" className="container-site pb-14 md:pb-20">
        <Reveal>
          <div
            data-reveal
            className="rounded-3xl bg-brand-600 px-6 py-10 text-center md:px-10 md:py-14"
          >
            <h2
              id="cta-heading"
              className="text-[1.75rem] leading-[1.15] font-semibold tracking-[-0.03em] text-white md:text-[2.25rem]"
            >
              {t("¿Listo para tu próxima escapada?")}
            </h2>
            <p className="mx-auto mt-3 max-w-md text-lg text-white/80">
              {t("Descubre nuestras excursiones y reserva tu plaza.")}
            </p>
            <ButtonLink
              href="/#excursiones"
              size="lg"
              className="mt-7 bg-yellow text-brand-600 hover:bg-yellow/90"
            >
              {t("Ver excursiones")}
            </ButtonLink>
          </div>
        </Reveal>
      </section>
    </>
  );
}
