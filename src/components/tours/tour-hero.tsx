/*
 * Hero of the product page, rebuilt on the owner's v2 mock ("Le Village de
 * Noël · Binatna v2"): navy gradient, a "tag" pill, the Lora headline (the
 * part after the colon in yellow italic), the summary as lead, fact chips,
 * the price next to a mint "Reservar mi plaza" pill and a countdown to the
 * next departure. Desktop puts the cover photo in a 4:5 frame on the right
 * with the yellow date chip; phones get the mock's full-bleed photo on top
 * with the copy rising over its fade.
 */
import { CalendarDays, Clock, Info, MapPin, Mountain, Timer } from "lucide-react";
import Image from "next/image";
import { Fragment } from "react";
import { Lora } from "next/font/google";
import Link from "@/components/i18n/link";
import { ButtonLink } from "@/components/ui/button";
import { PhotoCredit } from "@/components/ui/photo-credit";
import { Countdown } from "@/components/landings/designs/countdown";
import { createT } from "@/lib/i18n/translate";
import type { Locale } from "@/lib/i18n/config";
import {
  departureMinutes,
  formatDateLong,
  formatDateList,
  formatDuration,
  formatPrice,
  formatTime,
  isTimeTbc,
} from "@/lib/tours/format";
import { site } from "@/lib/site";
import { departureCities } from "@/lib/booking/pickup";
import type { TourDetail } from "@/lib/tours/types";

const lora = Lora({
  subsets: ["latin"],
  weight: ["600", "700"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-lora",
});

export const serif = "font-[family-name:var(--font-lora)]";
export const loraVariable = lora.variable;

const TZ = "Europe/Madrid";

/** "Village de Noël de Le Barcarès: Navidad junto al mar" -> two lines. */
function splitTitle(title: string): [string, string | null] {
  const at = title.indexOf(":");
  if (at < 0) return [title, null];
  const head = title.slice(0, at).trim();
  const tail = title.slice(at + 1).trim();
  return tail ? [head, tail] : [title, null];
}

export function TourHero({ tour, locale }: { tour: TourDetail; locale: Locale }) {
  const t = createT(locale);
  const openDates = tour.departures.filter((d) => d.status === "open" && d.seatsLeft > 0);
  const next = openDates[0] ?? null;
  const [head, tail] = splitTitle(tour.title);
  const cover = tour.image ?? tour.images[0] ?? null;
  const price = next?.priceCents ?? tour.priceFromCents;
  const minutes = tour.durationMinutes ?? (next ? departureMinutes(next) : null);
  const cities = departureCities({
    pickupPoints: tour.pickupPoints,
    meetingPoint: tour.meetingPoint,
    mapUrl: tour.mapUrl,
    fallbackPoint: site.meetingPoint,
    fallbackMapUrl: site.meetingPointMapHref,
  });
  // "Salida: {place}" and "{a} y {b}" split around the linked town names.
  const [salidaBefore, salidaAfter = ""] = t("Salida: {place}", { place: "\u0000" }).split(
    "\u0000",
  );
  const andWord = t("{a} y {b}", { a: "\u0000", b: "\u0000" }).split("\u0000")[1] ?? " y ";
  const fmtAt = (iso: string, opts: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, { ...opts, timeZone: TZ }).format(new Date(iso));
  const dateFmt = (opts: Intl.DateTimeFormatOptions) => fmtAt(next!.startsAt, opts);
  // Two or more open dates: the badge names them all ("2 · 3 ENE"), never only the nearest.
  const badgeDates = openDates.slice(0, 3);
  const oneMonth =
    badgeDates.length > 1 &&
    badgeDates.every(
      (d) =>
        fmtAt(d.startsAt, { month: "numeric", year: "numeric" }) ===
        dateFmt({ month: "numeric", year: "numeric" }),
    );
  const badgeDay = !next
    ? ""
    : oneMonth
      ? badgeDates.map((d) => fmtAt(d.startsAt, { day: "numeric" })).join(" · ")
      : dateFmt({ day: "numeric" });

  const facts = [
    {
      icon: CalendarDays,
      label: next
        ? openDates.length > 1
          ? formatDateList(
              openDates.map((d) => d.startsAt),
              locale,
            )
          : formatDateLong(next.startsAt, locale)
        : tour.departures.length === 0
          ? t("Viaje ya realizado")
          : t("Nuevas fechas próximamente"),
    },
    next && {
      icon: Clock,
      label:
        next.endsAt && isTimeTbc(next.startsAt)
          ? `${formatTime(next.startsAt, locale)} · ${t("regreso aprox. {time}", { time: formatTime(next.endsAt, locale) })}`
          : next.endsAt
            ? `${formatTime(next.startsAt, locale)} – ${formatTime(next.endsAt, locale)} h`
            : t("Salida {time}", { time: formatTime(next.startsAt, locale) }),
    },
    !next?.endsAt && minutes ? { icon: Timer, label: formatDuration(minutes) } : null,
    tour.difficulty ? { icon: Mountain, label: t(tour.difficulty) } : null,
  ].filter((f): f is { icon: typeof Clock; label: string } => Boolean(f));

  return (
    <section
      aria-labelledby="tour-heading"
      className={`${lora.variable} relative overflow-hidden bg-[#0F172A] text-white lg:bg-[linear-gradient(180deg,#0F172A_0%,#5B1FE8_100%)]`}
    >
      <div className="mx-auto grid max-w-[1120px] px-5 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:gap-10 lg:px-6 lg:pt-12 lg:pb-16">
        {/* Photo: full-bleed on top for phones, 4:5 frame on the right from lg. */}
        <figure className="relative -mx-5 lg:order-2 lg:mx-0">
          <span
            aria-hidden
            className="pointer-events-none absolute -inset-10 start-[10%] hidden bg-[radial-gradient(closest-side,rgba(252,185,44,0.28),transparent)] lg:block"
          />
          <div className="relative h-[72vh] min-h-[480px] overflow-hidden lg:h-auto lg:min-h-0 lg:rounded-[28px] lg:shadow-[0_30px_70px_rgba(0,0,0,0.45),0_0_0_1px_rgba(255,255,255,0.12)]">
            {cover ? (
              <Image
                src={cover.url}
                alt={cover.alt || ""}
                width={900}
                height={1125}
                priority
                sizes="(min-width: 1024px) 480px, 100vw"
                className="h-full w-full object-cover object-[center_45%] lg:aspect-[4/5] lg:max-h-[620px] lg:object-[center_40%]"
              />
            ) : (
              <div className="h-full w-full bg-[#5B1FE8] lg:aspect-[4/5]" />
            )}
            <div
              aria-hidden
              className="absolute inset-0 bg-[linear-gradient(180deg,rgba(4,34,75,0.55)_0%,rgba(4,34,75,0)_16%,rgba(4,34,75,0.15)_38%,rgba(4,34,75,0.8)_68%,#0F172A_100%)] lg:hidden"
            />
            {cover?.credit && (
              <PhotoCredit
                credit={cover.credit}
                className="top-auto end-4 bottom-4 hidden lg:block"
              />
            )}
          </div>
          {next && (
            <figcaption
              className={`${serif} absolute top-5 end-5 z-[3] flex items-center gap-2.5 rounded-2xl bg-yellow px-3.5 py-2.5 text-[#0F172A] shadow-[0_14px_30px_rgba(0,0,0,0.3)] lg:top-auto lg:end-auto lg:bottom-12 lg:-start-6 lg:rounded-[20px] lg:px-[18px] lg:py-3.5`}
            >
              <span className="text-[32px] leading-none font-bold lg:text-[42px]">{badgeDay}</span>
              <span className="font-sans text-[11px] leading-tight font-bold tracking-[0.1em] uppercase lg:text-[12px]">
                {dateFmt({ month: "short" }).replace(".", "")}
                <br />
                {dateFmt({ year: "numeric" })}
              </span>
            </figcaption>
          )}
        </figure>

        <div className="relative z-[3] -mt-48 pb-12 lg:order-1 lg:mt-0 lg:pb-0">
          <nav
            aria-label={t("Ruta de navegación")}
            className="mb-4 hidden text-[13px] text-[#B5C3D7] lg:block"
          >
            <ol className="flex flex-wrap gap-1">
              <li>
                <Link href="/" className="underline-offset-2 hover:text-white hover:underline">
                  {t("Inicio")}
                </Link>{" "}
                /
              </li>
              <li>
                <Link
                  href="/ofertas-de-viajes"
                  className="underline-offset-2 hover:text-white hover:underline"
                >
                  {t("Ofertas de viajes")}
                </Link>{" "}
                /
              </li>
              <li aria-current="page" className="font-semibold text-white">
                {tour.area ?? tour.title}
              </li>
            </ol>
          </nav>
          <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-[13px] font-semibold backdrop-blur-sm">
            <i aria-hidden className="size-2 rounded-full bg-yellow" />
            {tour.area
              ? t("Excursión de un día · {area}", { area: tour.area })
              : t("Excursión de un día desde Barcelona")}
          </p>
          <h1
            id="tour-heading"
            className={`${serif} mt-4 text-[clamp(34px,4.8vw,56px)] leading-[1.08] font-bold tracking-[-0.02em]`}
          >
            {head}
            {tail && (
              <>
                {/* Keeps the full title ("Head: tail") for screen readers and search engines. */}
                <span className="sr-only">: </span>
                <em className="mt-1 block text-yellow italic">{tail}</em>
              </>
            )}
          </h1>
          {tour.summary && (
            <p className="mt-4 max-w-[540px] text-[17px] text-[#D6E2F2] md:text-[18px]">
              {tour.summary}
            </p>
          )}
          <ul className="mt-6 flex flex-wrap gap-2.5">
            {facts.map(({ icon: Icon, label }) => (
              <li
                key={label}
                className="flex items-center gap-2 rounded-xl bg-white/8 px-3 py-2 text-[13px] font-semibold first-letter:uppercase sm:px-3.5 sm:py-2.5 sm:text-sm"
              >
                <Icon aria-hidden className="size-[16px] shrink-0 text-yellow sm:size-[18px]" />
                {label}
              </li>
            ))}
          </ul>
          {/* "Salida: Barcelona y Mataró" on one line; each town name (only)
              is dotted and opens its own Google Maps pin (owner 2026-12-23). */}
          <p className="mt-2.5 inline-flex max-w-full items-center gap-2 rounded-xl bg-white/8 px-3 py-2 text-[13px] font-semibold sm:px-3.5 sm:py-2.5 sm:text-sm">
            <MapPin aria-hidden className="size-[16px] shrink-0 text-yellow sm:size-[18px]" />
            <span>
              {salidaBefore}
              {cities.map((c, i) => (
                <Fragment key={c.city}>
                  {i > 0 && (i === cities.length - 1 ? andWord : ", ")}
                  <a
                    href={c.stops[0]!.mapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline decoration-dotted underline-offset-4 hover:text-yellow"
                  >
                    {t(c.city)}
                  </a>
                </Fragment>
              ))}
              {salidaAfter}
            </span>
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-x-3 gap-y-4">
            {price != null && (
              <p className="me-3 flex items-baseline gap-2">
                <span
                  className={`${serif} text-[38px] leading-none font-bold text-yellow md:text-[44px]`}
                >
                  {formatPrice(price, locale)}
                </span>
                <span className="text-sm text-[#B5C3D7]">{t("por persona")}</span>
              </p>
            )}
            {next && (
              <ButtonLink
                href="#reservar"
                size="lg"
                shape="pill"
                className="min-h-[52px] bg-mint px-6 font-bold text-navy shadow-[0_8px_20px_rgba(16,185,129,0.45)] hover:bg-mint-dark"
              >
                {t("Reservar mi plaza")}
              </ButtonLink>
            )}
          </div>
          {tour.priceNote && (
            <p className="mt-4 flex max-w-[540px] gap-2 rounded-xl bg-yellow/15 px-3.5 py-2.5 text-sm font-semibold text-yellow ring-1 ring-yellow/40 ring-inset">
              <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
              <span>{tour.priceNote}</span>
            </p>
          )}
          {next && (
            <>
              <p className="mt-3 text-sm text-[#B5C3D7]">
                {next.seatsLeft === 1
                  ? t("Queda 1 plaza libre")
                  : t("Quedan {n} plazas libres", { n: next.seatsLeft })}{" "}
                · {t("Pago seguro con tarjeta")}
              </p>
              <div className="max-w-[420px]">
                <Countdown
                  target={next.startsAt}
                  label={t("Cuenta atrás para la salida")}
                  units={[t("días"), t("horas"), t("min"), t("seg")]}
                />
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
