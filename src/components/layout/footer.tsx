import { CurrentYear } from "@/components/layout/current-year";
import { CookieSettingsButton } from "@/components/tracking/tracking";
import { PAYMENT_METHODS } from "@/lib/brand-assets";
import { ArrowUpRight, Lock, Mail, ShieldCheck } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/icons";
import Image from "next/image";
import Link from "@/components/i18n/link";
import { Logo } from "@/components/brand/logo";
import { buttonClasses } from "@/components/ui/button";
import { SOCIAL_LABELS, SOCIAL_NETWORKS, getSiteSettings } from "@/lib/settings";
import { getSiteContent } from "@/lib/site-content";
import { site as siteDefaults } from "@/lib/site";
import { getPublishedTours } from "@/lib/tours/queries";
import { createT } from "@/lib/i18n/translate";
import type { Locale } from "@/lib/i18n/config";

/**
 * Company identity shown in the footer trust block. The street address is the
 * owner's private one and stays only on the Aviso legal page.
 */
const LEGAL_NAME = "Tripcelona S.L.";
const LEGAL_NIF = "B05917125";

/**
 * Light footer: brand block and a contact card on top, five link columns,
 * then a one-line legal band. Hairlines separate the three rows.
 */
export async function Footer({ locale }: { locale: Locale }) {
  const t = createT(locale);
  const [site, tours, content] = await Promise.all([
    getSiteSettings(),
    getPublishedTours(locale).catch(() => []),
    getSiteContent(),
  ]);
  const footerColumns = content.footer;
  const socials = SOCIAL_NETWORKS.filter((n) => site.socials[n]);
  const openDepartures = tours.reduce(
    (sum, tour) => sum + tour.departures.filter((d) => d.status === "open").length,
    0,
  );

  return (
    <footer className="mt-auto border-t border-border-secondary bg-bg-primary text-fg-primary">
      <div className="container-site">
        <div className="grid gap-10 py-14 md:py-16 lg:grid-cols-[1fr_400px] lg:gap-16">
          <div>
            <Link href="/" className="inline-flex rounded-md">
              <Logo className="h-20" />
              <span className="sr-only"> - {t("inicio")}</span>
            </Link>
            <p className="mt-6 text-md font-semibold text-fg-primary">
              {t("Viaja tranquilo, vive intensamente")}
            </p>
            <p className="mt-2 max-w-md text-md text-fg-tertiary">
              {t("Autocar, guía local y logística incluidos. Salimos desde {place}.", {
                place: t(siteDefaults.meetingPoint),
              })}
            </p>
            {openDepartures > 0 && (
              <Link
                href="/ofertas-de-viajes"
                className="mt-6 inline-flex items-center gap-2 rounded-full bg-bg-secondary px-3 py-1.5 text-sm font-medium text-fg-secondary ring-1 ring-border-secondary ring-inset hover:text-fg-primary"
              >
                <span className="relative flex size-2">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-bg-success-solid opacity-60 motion-reduce:hidden" />
                  <span className="relative inline-flex size-2 rounded-full bg-bg-success-solid" />
                </span>
                {openDepartures === 1
                  ? t("1 salida abierta para reservar")
                  : t("{n} salidas abiertas para reservar", { n: openDepartures })}
              </Link>
            )}
          </div>

          <div className="rounded-xl bg-bg-secondary p-6 ring-1 ring-border-secondary ring-inset md:p-7">
            <h2 className="text-lg font-semibold tracking-tight">{t("¿Tienes alguna duda?")}</h2>
            <p className="mt-2 text-sm text-fg-tertiary">
              {t("¿Dudas? Escríbenos por WhatsApp: {phone}", { phone: site.whatsappDisplay })}
            </p>
            <a
              href={site.whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonClasses({ variant: "secondary", size: "lg" }, "mt-5 w-full")}
            >
              <WhatsAppIcon />
              {t("Escríbenos por WhatsApp")}
            </a>
            <p className="mt-3 text-center text-xs text-fg-tertiary">
              {t("Atención solo por WhatsApp (mensajes). No atendemos llamadas.")}
            </p>
            {site.email && (
              <a
                href={`mailto:${site.email}`}
                className="mt-2 flex items-center justify-center gap-2 text-sm text-fg-tertiary hover:text-fg-primary"
              >
                <Mail aria-hidden className="size-4" />
                {site.email}
              </a>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-x-6 gap-y-10 border-t border-border-secondary py-12 md:grid-cols-3 lg:grid-cols-5">
          {footerColumns.map((col) => (
            <nav key={col.title} aria-label={t(col.title)}>
              <h2 className="text-sm font-semibold text-fg-primary">{t(col.title)}</h2>
              <ul className="mt-4 space-y-3 text-sm">
                {col.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="text-fg-tertiary hover:text-fg-primary">
                      {t(link.label)}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="flex flex-col gap-4 border-t border-border-secondary py-6 sm:flex-row sm:items-center sm:gap-6">
          {/* Trust block: registered company + secure card payment. */}
          <div
            data-testid="legal-identity"
            className="flex flex-col gap-3 rounded-xl bg-bg-secondary px-4 py-3 ring-1 ring-border-secondary ring-inset sm:flex-row sm:items-center sm:gap-4"
          >
            <div className="flex items-center gap-2.5">
              <ShieldCheck aria-hidden className="size-5 shrink-0 text-fg-brand-secondary" />
              <div className="leading-tight">
                <p className="text-sm font-semibold text-fg-primary">
                  {LEGAL_NAME} · {t("NIF")} {site.legal.nif ?? LEGAL_NIF}
                </p>
                <p className="mt-0.5 flex items-center gap-1 text-xs text-fg-tertiary">
                  <Lock aria-hidden className="size-3" />
                  {t("Pago seguro con tarjeta")}
                </p>
              </div>
            </div>
            <ul className="flex flex-wrap gap-1.5" aria-label={t("Tarjetas aceptadas")}>
              {PAYMENT_METHODS.map((m) => (
                <li key={m.name}>
                  <Image
                    src={m.src}
                    alt={m.name}
                    width={72}
                    height={45}
                    className="h-6 w-auto rounded ring-1 ring-border-secondary ring-inset"
                  />
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="flex flex-col gap-4 border-t border-border-secondary py-8 text-sm text-fg-tertiary md:flex-row md:items-center md:justify-between">
          <div className="flex flex-col gap-1">
            <p>
              © <CurrentYear /> Binatna · {t("Binatna es una marca de Tripcelona S.L.")} ·
              Barcelona, {t("España")}
              {site.email && (
                <>
                  {" · "}
                  <a href={`mailto:${site.email}`} className="hover:text-fg-primary">
                    {site.email}
                  </a>
                </>
              )}
              {" · "}
              <Link href="/creditos" className="hover:text-fg-primary">
                {t("Créditos de fotos y vídeo")}
              </Link>
              {" · "}
              <CookieSettingsButton />
            </p>
          </div>
          {socials.length > 0 && (
            <ul className="flex flex-wrap gap-4" aria-label={t("Redes sociales")}>
              {socials.map((n) => (
                <li key={n}>
                  <a
                    href={site.socials[n]}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 hover:text-fg-primary"
                  >
                    {SOCIAL_LABELS[n]}
                    <ArrowUpRight aria-hidden className="size-3.5" />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </footer>
  );
}
