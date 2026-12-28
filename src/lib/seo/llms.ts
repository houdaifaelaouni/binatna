import { pickupLabel } from "@/lib/booking/pickup";
import type { TourSummary } from "@/lib/tours/types";

/** Every trip leaves from these two stops (owner, 2026-12-23); times are on each trip page. */
export const LLMS_DEPARTURE_LINE =
  "- Puntos de salida: Barcelona (parada al lado de Plaça de Catalunya, metro L1/L3 Catalunya) y Mataró (Estación de Servicio Repsol). Los horarios de cada parada están en la página de cada excursión.";

const euros = (c: number) => `${Math.round(c / 100)} €`;

const dateEs = (iso: string) =>
  new Intl.DateTimeFormat("es-ES", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Europe/Madrid",
  }).format(new Date(iso));

/**
 * One llms.txt line per trip: price, the next open date and how it is paid
 * (online part + cash on boarding), so AI answers quote the facts of the day.
 */
export function llmsTourLine(t: TourSummary, base: string): string {
  const next = t.departures.find((d) => d.status === "open");
  const price = next?.priceCents ?? t.priceFromCents;
  const parts = [`- [${t.title}](${base}/excursiones/${t.slug}): ${t.area ?? "Barcelona"}.`];
  if (price != null) parts.push(`${euros(price)} / persona.`);
  if (next) {
    parts.push(`Próxima salida: ${dateEs(next.startsAt)}.`);
    if (next.depositCents != null && next.depositCents < next.priceCents)
      parts.push(
        `Pago: ${euros(next.depositCents)} online al reservar y ${euros(next.priceCents - next.depositCents)} en efectivo al subir al autocar.`,
      );
    // A date with its own boarding points (e.g. Pas de la Casa 3 Jan 2027 leaves
    // from Estación del Norte) says so; the line goes away once that date has passed.
    const own = (next.pickupPoints ?? []).map(pickupLabel);
    const usual = (t.pickupPoints ?? []).map(pickupLabel);
    if (own.length && own.join("|") !== usual.join("|"))
      parts.push(`Salida de esta fecha: ${own.join(" / ")}.`);
  } else {
    parts.push("Próximas fechas muy pronto.");
  }
  const summary = t.summary?.replace(/\s*Próximas fechas muy pronto\.?\s*$/i, "").trim();
  if (summary) parts.push(summary);
  return parts.join(" ");
}
