"use client";

import { cn } from "@/lib/cn";
import { WhatsAppIcon } from "@/components/ui/icons";
import type { Locale } from "@/lib/i18n/config";
import { createT } from "@/lib/i18n/translate";
import { site } from "@/lib/site";

/**
 * Small square WhatsApp button fixed bottom-right on every public page (owner
 * request 2026-12-16: square and small, no pill label). The ready-made message
 * follows the language and, on a trip page, names the trip (read from the
 * page's h1 at click time).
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
          "group fixed end-4 bottom-4 z-40 block rounded-xl shadow-lg ring-1 ring-black/10 transition hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#25D366] md:end-6 md:bottom-6 print:hidden",
          // Past trips show the programme only, with no contact button.
          "[body:has([data-past-trip])_&]:hidden",
          // Sit above a page's sticky "Reservar" bar instead of covering it.
          "max-md:[body:has([data-sticky-cta=md])_&]:bottom-24",
          "max-lg:[body:has([data-sticky-cta=lg])_&]:bottom-24",
        )}
      >
        {/* Soft green glow that "breathes" behind the button (owner request
            2026-12-23, option 3). Only opacity/transform animate; it never
            takes taps and stays still when the phone asks for less motion. */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 rounded-xl bg-[#25D366] opacity-30 blur-[12px] animate-[wa-glow_2.8s_ease-in-out_infinite] motion-reduce:animate-none"
        />
        {/* The owner's WhatsApp app logo (green squircle), shown as is. */}
        <WhatsAppIcon
          aria-hidden
          className="block size-11 rounded-xl motion-reduce:transition-none"
        />
      </a>
    </aside>
  );
}
