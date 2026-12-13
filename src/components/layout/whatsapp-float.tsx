"use client";

import { cn } from "@/lib/cn";
import { WhatsAppIcon } from "@/components/ui/icons";
import type { Locale } from "@/lib/i18n/config";
import { createT } from "@/lib/i18n/translate";
import { site } from "@/lib/site";

/**
 * WhatsApp button fixed bottom-right on every public page, in the same style as
 * the site's other WhatsApp buttons (Tripcelona design: green, icon + label). The ready-made message follows the language and,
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
        aria-label={t("Pregúntanos por WhatsApp")}
        className={cn(
          "group fixed end-4 bottom-4 z-40 flex items-center gap-2 md:end-6 md:bottom-6 print:hidden",
          // Past trips show the programme only, with no contact button.
          "[body:has([data-past-trip])_&]:hidden",
          // Sit above a page's sticky "Reservar" bar instead of covering it.
          "max-md:[body:has([data-sticky-cta=md])_&]:bottom-24",
          "max-lg:[body:has([data-sticky-cta=lg])_&]:bottom-24",
        )}
      >
        <span className="hidden rounded-full bg-white px-3.5 py-2 text-sm font-semibold text-navy shadow-lg ring-1 ring-black/5 sm:inline">
          {t("Pregúntanos")}
        </span>
        {/* The owner's WhatsApp app logo (green squircle), shown as is. */}
        <WhatsAppIcon
          aria-hidden
          className="size-14 drop-shadow-lg transition-transform duration-200 group-hover:scale-105 motion-reduce:transition-none"
        />
      </a>
    </aside>
  );
}
