import { departureCities } from "@/lib/booking/pickup";
import type { Locale } from "@/lib/i18n/config";
import { createT } from "@/lib/i18n/translate";
import { site } from "@/lib/site";
import {
  departureMinutes,
  formatDateLong,
  formatDuration,
  formatPrice,
  formatTime,
  isTimeTbc,
} from "@/lib/tours/format";
import type { TourDetail } from "@/lib/tours/types";

export type FactRow = {
  label: string;
  value: string;
  /** Departure row only: one line per town, with its map link. */
  stops?: { text: string; mapUrl: string }[];
};

/**
 * "De un vistazo": the key facts of a trip in one small table at the top of
 * the page (owner, 2027-01-01), so people and AI answers find price, date
 * and stops without reading the whole page. Everything comes from the DB:
 * the next open date (its own boarding points when it has them), else the
 * soonest sold-out date, else "Nuevas fechas próximamente".
 */
export function tripFacts(tour: TourDetail, locale: Locale): FactRow[] {
  const t = createT(locale);
  const open = tour.departures.find((d) => d.status === "open") ?? null;
  const soldOut = open ? null : (tour.departures.find((d) => d.status === "sold_out") ?? null);
  const dep = open ?? soldOut;
  const rows: FactRow[] = [];

  const price = dep?.priceCents ?? tour.priceFromCents;
  if (price !== null && price !== undefined) {
    const deposit = dep?.depositCents ?? null;
    let value = `${formatPrice(price, locale)} ${t("por persona")}`;
    if (deposit !== null && deposit > 0 && deposit < price) {
      value += ` (${t("{online} online + {cash} en efectivo al subir al autocar", {
        online: formatPrice(deposit, locale),
        cash: formatPrice(price - deposit, locale),
      })})`;
    }
    rows.push({ label: t("Precio"), value });
  }

  rows.push({
    label: t("Fecha"),
    value: open
      ? formatDateLong(open.startsAt, locale)
      : soldOut
        ? `${formatDateLong(soldOut.startsAt, locale)} · ${t("Completo")}`
        : t("Nuevas fechas próximamente"),
  });

  const cities = departureCities({
    pickupPoints: dep?.pickupPoints?.length ? dep.pickupPoints : tour.pickupPoints,
    meetingPoint: tour.meetingPoint,
    mapUrl: tour.mapUrl,
    fallbackPoint: site.meetingPoint,
    fallbackMapUrl: site.meetingPointMapHref,
  });
  const stops = cities.flatMap((c) =>
    c.stops.map((s) => {
      const time = s.time ?? (dep ? formatTime(dep.startsAt, locale) : null);
      return {
        text: [t(c.city), time, t(s.place)].filter(Boolean).join(" · "),
        mapUrl: s.mapUrl,
      };
    }),
  );
  rows.push({
    label: t("Salida"),
    value: stops.map((s) => s.text).join(" / "),
    stops,
  });

  // No length while the start time is not fixed (it would be a guess).
  const tbc = dep ? isTimeTbc(dep.startsAt) : false;
  const minutes = dep && !tbc ? departureMinutes(dep) : null;
  const length = tbc ? null : minutes && minutes > 0 ? minutes : tour.durationMinutes;
  if (length && length > 0) {
    rows.push({ label: t("Duración del día"), value: `${t("unas")} ${formatDuration(length)}` });
  }

  rows.push({
    label: t("Cancelación"),
    value: `${t("Cancelación gratuita hasta 14 días antes del viaje.")} ${t("Después, no podemos devolverte el dinero.")}`,
  });
  return rows;
}
