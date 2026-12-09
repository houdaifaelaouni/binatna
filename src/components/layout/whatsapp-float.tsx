"use client";

import { WhatsAppIcon } from "@/components/ui/icons";
import type { Locale } from "@/lib/i18n/config";
import { createT } from "@/lib/i18n/translate";
import { site } from "@/lib/site";

/**
 * Round green WhatsApp button, fixed bottom-right on every public page (owner
 * plan 2026-12-09, phase 6). The ready-made message follows the language and,
 * on a trip page, names the trip (read from the page's h1 at click time).
 */
export function WhatsAppFloat({ locale }: { locale: Locale }) {
  const t = createT(locale);
  const general = t("Hola Binatna, tengo una pregunta");

  const open = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const onTrip = /\/excursiones\//.test(window.location.pathname);
    const trip = onTrip ? document.querySelector("h1")?.textContent?.trim() : "";
    if (!trip) return;
    e.currentTarget.href = `${site.whatsappHref}?text=${encodeURIComponent(
      t("Hola Binatna, tengo una pregunta sobre el viaje: {trip}", { trip }),
    )}`;
  };

  // Inside a landmark so every bit of the page belongs to one (axe "region").
  return (
    <aside aria-label={t("Escríbenos por WhatsApp")}>
      <a
        href={`${site.whatsappHref}?text=${encodeURIComponent(general)}`}
        onClick={open}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={t("Escríbenos por WhatsApp")}
        className="fixed right-4 bottom-4 z-40 flex size-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg ring-1 ring-black/5 transition hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#25D366] md:right-6 md:bottom-6 print:hidden"
      >
        <WhatsAppIcon aria-hidden className="size-7" />
      </a>
    </aside>
  );
}
