/*
 * Home page sections in Untitled UI marketing layouts (MIT, © 2025 Untitled
 * UI, https://github.com/untitleduico/react; see THIRD_PARTY_NOTICES.md):
 * section header, feature grid with featured icons, destination tiles and a
 * CTA band. Built from scratch where the original block is PRO-only. Copy
 * only states facts already published on the site.
 */
import { MapPin, MessageCircle } from "lucide-react";
import Link from "@/components/i18n/link";
import type { ReactNode } from "react";
import { FeaturedIcon } from "@/components/uui/foundations/featured-icon/featured-icon";
import { createT } from "@/lib/i18n/translate";
import type { Locale } from "@/lib/i18n/config";
import { site } from "@/lib/site";
import { Reveal } from "@/components/motion/reveal";
import { ContactForm } from "@/components/forms/contact-form";

export function SectionHeader({
  id,
  eyebrow,
  title,
  lead,
  action,
}: {
  id: string;
  eyebrow: string;
  title: string;
  lead?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
      <div className="max-w-3xl">
        <p className="text-[13px] font-medium tracking-[0.03em] text-fg-brand-secondary">{eyebrow}</p>
        <h2
          id={id}
          className="mt-3 text-3xl leading-[1.15] font-semibold text-fg-primary md:text-4xl md:leading-[1.15]"
        >
          {title}
        </h2>
        {lead && <p className="mt-4 text-lg text-fg-tertiary">{lead}</p>}
      </div>
      {action}
    </div>
  );
}

export function ContactSection({
  phoneHref,
  phoneDisplay,
  whatsappHref,
  meetingPoint = site.meetingPoint,
  locale,
}: {
  phoneHref: string;
  phoneDisplay: string;
  whatsappHref: string;
  /** From Admin > Ajustes (falls back to the default meeting point). */
  meetingPoint?: string;
  locale: Locale;
}) {
  const t = createT(locale);
  const items = [
    {
      icon: MessageCircle,
      title: t("Escríbenos por WhatsApp"),
      body: `${phoneDisplay} · ${t("Atención solo por WhatsApp (mensajes). No atendemos llamadas.")}`,
      href: whatsappHref || phoneHref,
    },
    {
      icon: MapPin,
      title: t("Punto de salida"),
      body: t(meetingPoint),
      href: `https://www.google.com/maps/search/${encodeURIComponent(meetingPoint)}`,
    },
  ];
  return (
    <section aria-labelledby="hablemos-heading" className="bg-bg-secondary py-16 md:py-24">
      <div className="container-site grid gap-12 lg:grid-cols-2">
        <div>
          <SectionHeader
            id="hablemos-heading"
            eyebrow={t("Contacto")}
            title={t("Hablemos")}
            lead={t(
              "¿Tienes dudas sobre una excursión? Escríbenos y te respondemos lo antes posible.",
            )}
          />
          <ul className="mt-10 space-y-6">
            {items.map((it) => (
              <li key={it.title} className="flex gap-4">
                <FeaturedIcon icon={it.icon} color="brand" theme="light" size="lg" />
                <div>
                  <h3 className="text-lg font-semibold text-fg-primary">{it.title}</h3>
                  <a
                    href={it.href}
                    {...(it.href.startsWith("http")
                      ? { target: "_blank", rel: "noopener noreferrer" }
                      : {})}
                    className="text-md text-fg-brand-secondary hover:underline"
                  >
                    {it.body}
                  </a>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-xl bg-bg-primary p-6 ring-1 ring-border-secondary ring-inset md:p-8">
          <ContactForm />
        </div>
      </div>
    </section>
  );
}
