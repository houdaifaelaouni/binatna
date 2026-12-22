import type { Metadata } from "next";
import { PageHero } from "@/components/layout/page-hero";
import Link from "@/components/i18n/link";
import { ContactForm } from "@/components/forms/contact-form";
import { WhatsAppCta } from "@/components/tours/empty-state";
import { getSiteSettings } from "@/lib/settings";
import { site } from "@/lib/site";
import { createT } from "@/lib/i18n/translate";
import { pageMeta } from "@/lib/i18n/seo";
import { isLocale } from "@/lib/i18n/config";
import { notFound } from "next/navigation";
import { Illustration } from "@/components/illustrations/illustration";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/contactanos">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = createT(lang);
  return pageMeta(lang, "/contactanos", {
    title: t("Contacto"),
    description: t("Escríbenos por WhatsApp o por email para reservas y excursiones para grupos."),
  });
}

// Copy from the live page (WordPress export, 2026-11-10).
export default async function ContactPage({ params }: PageProps<"/[lang]/contactanos">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = createT(lang);
  const s = await getSiteSettings();
  return (
    <>
      <PageHero
        eyebrow={t("Contacto")}
        title={t("¿En qué podemos ayudarte?")}
        intro={t(
          "Estamos aquí para tu grupo 24 horas, 7 días a la semana, listos para la aventura.",
        )}
      />
      <div className="container-site grid gap-8 py-10 md:py-14 lg:grid-cols-[1fr_320px]">
        <section
          aria-labelledby="form-title"
          className="rounded-2xl border border-border-secondary bg-white p-5 md:p-6"
        >
          <h2 id="form-title" className="mb-4 text-display-sm">
            {t(
              "Completa el formulario y uno de nuestros expertos en viajes y logística se pondrá en contacto.",
            )}
          </h2>
          <ContactForm />
        </section>
        <aside className="space-y-6">
          <Illustration name="mail" className="aspect-[4/3] w-full max-w-[320px]" />
          <div>
            <h2 className="text-display-sm">WhatsApp</h2>
            <p className="mt-1">
              {t("¿Dudas? Escríbenos por WhatsApp:")}{" "}
              <a
                href={s.whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-blue underline"
              >
                {s.whatsappDisplay}
              </a>
            </p>
            <p className="mt-1 text-sm text-fg-tertiary">
              {t("Atención solo por WhatsApp (mensajes). No atendemos llamadas.")}
            </p>
            <div className="mt-3">
              <WhatsAppCta
                message="Hola Binatna, quiero información sobre vuestras excursiones."
                label="Escríbenos por WhatsApp"
                locale={lang}
              />
            </div>
          </div>
          {s.email && (
            <div>
              <h2 className="text-display-sm">{t("Email")}</h2>
              <a
                href={`mailto:${s.email}`}
                className="mt-1 block font-semibold text-blue underline"
              >
                {s.email}
              </a>
            </div>
          )}
          <div>
            <h2 className="text-display-sm">{t("Punto de salida")}</h2>
            <a
              href={site.meetingPointMapHref}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 block text-blue underline"
            >
              {t(s.meetingPoint)}
            </a>
          </div>
          <p>
            <Link href="/preguntas-frecuentes" className="text-blue underline">
              {t("Preguntas frecuentes")}
            </Link>
          </p>
        </aside>
      </div>
    </>
  );
}
