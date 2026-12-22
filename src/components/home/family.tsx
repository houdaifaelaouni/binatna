/*
 * "Nuestra familia" (owner plan, stage 4): a short text about the community
 * and, when the owner has typed them in Admin > Ajustes, the real community
 * numbers. A figure that is not set is not shown; nothing is invented.
 */
import { Camera, MessageCircle } from "lucide-react";
import type { Locale } from "@/lib/i18n/config";
import { createT } from "@/lib/i18n/translate";
import { INTL } from "@/lib/tours/format";
import type { CommunityStats } from "@/lib/settings";

export function FamilySection({
  stats,
  whatsappHref,
  instagramHref,
  locale,
}: {
  stats: CommunityStats;
  whatsappHref: string;
  instagramHref?: string;
  locale: Locale;
}) {
  const t = createT(locale);
  const fmt = new Intl.NumberFormat(INTL[locale]);
  const figures = [
    { value: stats.travellers, label: t("Viajeros") },
    { value: stats.trips, label: t("Viajes realizados") },
    { value: stats.destinations, label: t("Destinos") },
    { value: stats.followers, label: t("Seguidores en Instagram") },
  ].filter((f): f is { value: number; label: string } => f.value !== null);

  return (
    <section aria-labelledby="familia-heading" className="bg-bg-secondary py-16 md:py-24">
      <div className="container-site">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-[13px] font-medium tracking-[0.03em] text-fg-brand-secondary">
            {t("Nuestra familia")}
          </p>
          <h2
            id="familia-heading"
            className="mt-3 text-3xl leading-[1.15] font-semibold text-fg-primary md:text-4xl"
          >
            {t("Más que un viaje, una familia")}
          </h2>
          <p className="mt-5 text-lg leading-relaxed text-fg-tertiary">
            {t(
              "Binatna nació para nuestra comunidad: gente que comparte idioma, cultura y ganas de descubrir. Viajamos juntos, hablamos tu idioma y cuidamos de cada uno como si fuera de casa. Aquí no eres un cliente: eres parte de la familia.",
            )}
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <a
              href={`${whatsappHref}?text=${encodeURIComponent(t("Hola Binatna, tengo una pregunta"))}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg bg-mint px-5 py-3 font-semibold text-navy ring-1 ring-black/5 ring-inset hover:bg-mint-dark"
            >
              <MessageCircle aria-hidden className="size-5" />
              {t("Únete a nosotros")}
            </a>
            {instagramHref && (
              <a
                href={instagramHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg bg-bg-primary px-5 py-3 font-semibold text-fg-primary ring-1 ring-border-secondary ring-inset hover:bg-bg-primary_hover"
              >
                <Camera aria-hidden className="size-5" />
                {t("Síguenos en Instagram")}
              </a>
            )}
          </div>
        </div>

        {figures.length > 0 && (
          <dl
            aria-label={t("Nuestra comunidad en cifras")}
            className="mx-auto mt-12 grid max-w-4xl grid-cols-2 gap-4 md:grid-cols-4"
          >
            {figures.map((f) => (
              <div
                key={f.label}
                className="flex flex-col-reverse rounded-2xl bg-bg-primary px-4 py-6 text-center ring-1 ring-border-secondary ring-inset"
              >
                <dt className="mt-1 text-sm text-fg-tertiary">{f.label}</dt>
                <dd className="text-3xl font-semibold tracking-tight text-fg-brand-secondary md:text-4xl">
                  {fmt.format(f.value)}+
                </dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </section>
  );
}
