/*
 * Campaign landing for the Christmas market day trip, rebuilt on the owner's v2
 * mock: Lora headings over Montserrat copy, navy/yellow/cyan palette, 18px
 * cards with a soft navy shadow, a full-bleed photo hero with the yellow date
 * chip, a photo banner, the family block, a dotted timeline, cyan/grey
 * included boxes and FAQ cards. The last block is the payment card: it picks
 * how many people come and hands off to the normal checkout
 * (reservar?salida=…&personas=…), where the card payment goes through the
 * gateway already configured in Admin > Pagos and the ticket arrives by email.
 *
 * Campaign copy is Spanish only on purpose (the page is noindex): it is not
 * translated, so it uses plain strings instead of t().
 */
import {
  Bus,
  CalendarDays,
  Check,
  Clock,
  CreditCard,
  Gift,
  MapPin,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Ticket,
  Trees,
  X,
} from "lucide-react";
import Image from "next/image";
import { Lora, Montserrat } from "next/font/google";
import Link from "@/components/i18n/link";
import { ButtonLink } from "@/components/ui/button";
import { PhotoCredit } from "@/components/ui/photo-credit";
import { MAX_TRAVELLERS } from "@/lib/booking/schema";
import { localizePath } from "@/lib/i18n/config";
import { formatDateLong, formatPrice, formatTime } from "@/lib/tours/format";
import type { Departure, TourSummary } from "@/lib/tours/types";
import type { LandingProps } from "../default-landing";
import { Countdown } from "./countdown";

/** The departure this page advertises (Dom 27 dic 2026). */
const TARGET_DAY = "2026-12-27";
const TZ = "Europe/Madrid";

/** Mock typography: serif display over sans copy, scoped to this page. */
const lora = Lora({
  subsets: ["latin"],
  weight: ["600", "700"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-lora",
});

const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-mont",
});

const serif = "font-[family-name:var(--font-lora)]";

/** Calendar day of an instant in Madrid, as YYYY-MM-DD. */
function madridDay(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso));
}

function pickDeparture(tour: TourSummary | null): Departure | null {
  const open = (tour?.departures ?? []).filter((d) => d.status === "open" && d.seatsLeft > 0);
  return open.find((d) => madridDay(d.startsAt) === TARGET_DAY) ?? open[0] ?? null;
}

const plan = [
  {
    time: "10:00",
    title: "Salida desde Barcelona",
    body: "Nos vemos en el punto de encuentro 15 minutos antes. El autocar sale puntual.",
    key: true,
  },
  {
    time: "12:30",
    title: "Llegada a Le Barcarès",
    body: "Entramos al Village de Noël con la entrada ya incluida.",
    key: true,
  },
  {
    time: "12:30 – 19:30",
    title: "Tarde libre en el pueblo navideño",
    body: "Casetas, luces, pista de hielo, atracciones y puestos de comida. El guía te indica la hora y el punto de reencuentro.",
    key: false,
  },
  {
    time: "19:30",
    title: "Regreso a Barcelona",
    body: "Salimos del recinto a la hora indicada.",
    key: false,
  },
  {
    time: "22:00",
    title: "Llegada a Barcelona",
    body: "Hora aproximada, según el tráfico.",
    key: false,
  },
];

const highlights = [
  {
    icon: Trees,
    title: "Casitas y luces",
    body: "Calles de chalets de madera, abetos nevados y casas de jengibre gigantes a orillas del mar.",
  },
  {
    icon: Snowflake,
    title: "Pista de hielo y atracciones",
    body: "Patinaje, noria y juegos para los más pequeños dentro del recinto (se pagan aparte).",
  },
  {
    icon: Gift,
    title: "Dulces y vino caliente",
    body: "Crepês, churros, chocolate y puestos de comida para pasar la tarde sin prisa.",
  },
  {
    icon: Sparkles,
    title: "El Lydia iluminado",
    body: "El histórico paquebote del puerto, vestido de Navidad, es la foto del día.",
  },
];

const familyPoints = [
  "Entrada al recinto incluida en el precio",
  "Guía de Binatna durante todo el día",
  "Tarde libre de 12:30 a 19:30 para ir a vuestro ritmo",
  "Pista de hielo y atracciones dentro del recinto",
  "Vuelta a Barcelona de noche, con las luces encendidas",
];

const included = [
  "Autocar de ida y vuelta desde Barcelona",
  "Entrada al Village de Noël",
  "Guía de Binatna durante todo el día",
];

const notIncluded = [
  "Comidas y bebidas en los puestos",
  "Pista de hielo y atracciones",
  "Compras y gastos personales",
];

const tips = [
  { title: "DNI o pasaporte", body: "Vamos a Francia: llévalo en vigor, también los niños." },
  { title: "Ropa de abrigo", body: "Junto al mar refresca mucho por la tarde." },
  { title: "Calzado cómodo", body: "Dentro del recinto se camina bastante." },
  { title: "Paga en euros", body: "En la mayoría de puestos aceptan tarjeta." },
];

const faqs = [
  {
    q: "¿Necesito documentación?",
    a: "Sí. Le Barcarès está en Francia, así que lleva tu DNI o pasaporte en vigor.",
  },
  {
    q: "¿La entrada al recinto está incluida?",
    a: "Sí, la entrada al Village de Noël está incluida en el precio de la excursión.",
  },
  {
    q: "¿A qué hora volvemos?",
    a: "Salimos de Le Barcarès a las 19:30 y llegamos a Barcelona hacia las 22:00, según el tráfico.",
  },
  {
    q: "¿Puedo ir con niños?",
    a: "Sí, es un plan familiar. Los menores tienen que ir acompañados y llevar su documentación.",
  },
];

export function VillageDeNoel({ tour, locale, meetingPoint }: LandingProps) {
  const departure = pickDeparture(tour);
  const priceCents = departure?.priceCents ?? tour?.priceFromCents ?? 4000;
  const checkoutHref = departure
    ? `/reservar?salida=${departure.id}`
    : tour
      ? `/excursiones/${tour.slug}`
      : "/ofertas-de-viajes";
  const meetingShort = meetingPoint.split(/[,(]/)[0]?.trim() || meetingPoint;
  const banner = tour?.gallery?.[0] ?? tour?.image ?? null;
  const maxTravellers = Math.min(departure?.seatsLeft ?? 1, MAX_TRAVELLERS);
  const dayLabel = departure
    ? formatDateLong(departure.startsAt, locale)
    : "Domingo 27 de diciembre";

  return (
    <div
      className={`${lora.variable} ${montserrat.variable} font-[family-name:var(--font-mont)] text-[#0F172A]`}
    >
      {/* Hero ------------------------------------------------------------------ */}
      <section
        aria-labelledby="village-heading"
        className="relative isolate flex min-h-[560px] items-end overflow-hidden bg-[#0F172A] text-white lg:min-h-[720px]"
      >
        <div className="mx-auto flex w-full max-w-[1120px] flex-col px-5 pt-16 pb-32 md:pb-16 lg:px-6 lg:py-24">
          <div className="relative z-[3] max-w-[720px]">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-2 text-[13px] font-semibold">
              <i aria-hidden className="size-2 rounded-full bg-yellow" />
              {dayLabel}
            </p>
            <h1
              className={`${serif} mt-5 text-[clamp(40px,6.4vw,72px)] leading-[1.08] font-bold tracking-[-0.02em]`}
            >
              Le Village de Noël
              <em className="mt-1 block text-yellow italic">desde Barcelona</em>
            </h1>
            <p className="mt-4 max-w-[540px] text-[17px] text-[#D6E2F2] md:text-[18px]">
              {tour?.summary ??
                "Un día de Navidad en el sur de Francia: el gran pueblo navideño de Le Barcarès, con el autocar y la entrada incluidos."}
            </p>
            <ul className="mt-6 flex flex-wrap gap-2.5">
              {[
                { icon: Bus, label: "Autocar ida y vuelta" },
                { icon: Ticket, label: "Entrada incluida" },
                { icon: Clock, label: "10:00 – 22:00 h" },
                { icon: MapPin, label: `Salida: ${meetingShort}` },
              ].map(({ icon: Icon, label }) => (
                <li
                  key={label}
                  className="flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-[13px] font-semibold sm:px-3.5 sm:py-2.5 sm:text-sm"
                >
                  <Icon aria-hidden className="size-[16px] shrink-0 text-yellow sm:size-[18px]" />
                  {label}
                </li>
              ))}
            </ul>
            <div className="mt-7 flex flex-wrap items-center gap-x-3 gap-y-4">
              <p className="me-3 flex items-baseline gap-2">
                <span className={`${serif} text-[38px] leading-none font-bold text-yellow`}>
                  {formatPrice(priceCents, locale)}
                </span>
                <span className="text-sm text-[#B5C3D7]">
                  por persona
                  <br /> todo incluido*
                </span>
              </p>
              <ButtonLink
                href={checkoutHref}
                size="lg"
                shape="pill"
                className="min-h-[52px] px-6 font-bold text-[#0F172A] shadow-[0_8px_20px_rgba(252,185,44,0.35)] hover:bg-yellow/90 bg-yellow"
              >
                Reservar mi plaza
              </ButtonLink>
            </div>
            {departure && (
              <p className="mt-3 text-sm text-[#B5C3D7]">
                {departure.seatsLeft === 1
                  ? "Queda 1 plaza libre"
                  : `Quedan ${departure.seatsLeft} plazas libres`}{" "}
                · Pago seguro con tarjeta
              </p>
            )}
            <Countdown target={departure?.startsAt ?? "2026-12-27T10:00:00+01:00"} />
          </div>

          <figure className="pointer-events-none absolute inset-0 -z-10 m-0">
            <span
              aria-hidden
              className="absolute -inset-x-10 -inset-y-10 hidden bg-[radial-gradient(closest-side,rgba(252,185,44,0.28),transparent)] lg:block"
            />
            <div className="relative h-full overflow-hidden">
              {tour?.image && (
                <Image
                  src={tour.image.url}
                  alt={tour.image.alt || "Village de Noël de Le Barcarès"}
                  fill
                  priority
                  sizes="100vw"
                  className="object-cover object-[center_45%] lg:object-[center_40%]"
                />
              )}
              <div
                aria-hidden
                className="absolute inset-0 bg-[linear-gradient(180deg,rgba(4,34,75,0.45)_0%,rgba(4,34,75,0.72)_45%,#0F172A_100%)] lg:bg-[linear-gradient(90deg,rgba(4,34,75,0.86)_0%,rgba(4,34,75,0.55)_46%,rgba(4,34,75,0.15)_100%)]"
              />
              {tour?.image && <PhotoCredit credit={tour.image.credit} />}
            </div>
          </figure>

          {departure && (
            <div
              className={`${serif} absolute top-24 end-4 z-[3] flex items-center gap-2.5 rounded-2xl bg-yellow px-3.5 py-2.5 text-[#0F172A] shadow-[0_14px_30px_rgba(0,0,0,0.3)] lg:top-10 lg:end-6 lg:px-4 lg:py-3.5`}
            >
              <span className="text-[32px] leading-none font-bold lg:text-[42px]">
                {new Intl.DateTimeFormat("es-ES", { day: "numeric", timeZone: TZ }).format(
                  new Date(departure.startsAt),
                )}
              </span>
              <span className="text-[11px] leading-tight font-bold tracking-[0.1em] uppercase lg:text-[12px]">
                {new Intl.DateTimeFormat("es-ES", { month: "short", timeZone: TZ })
                  .format(new Date(departure.startsAt))
                  .replace(".", "")
                  .toUpperCase()}
                <br />
                Diciembre
              </span>
            </div>
          )}
        </div>
      </section>

      {/* Qué vas a vivir ------------------------------------------------------- */}
      <section aria-labelledby="vivir-heading" className="py-14 md:py-[72px]">
        <div className="mx-auto max-w-[1120px] px-5 md:px-6">
          <div className="mb-9 max-w-[680px]">
            <p className="text-[13px] font-bold tracking-[0.14em] text-cyan uppercase">
              Qué vas a vivir
            </p>
            <h2
              id="vivir-heading"
              className={`${serif} mt-2 text-[clamp(28px,4vw,40px)] leading-[1.15] font-bold text-blue`}
            >
              Un pueblo entero dedicado a la Navidad
            </h2>
            <p className="mt-3 text-[#545E67]">
              Cada invierno, Le Barcarès monta uno de los mercados navideños más conocidos del sur
              de Francia: calles de casitas iluminadas junto al mar, música y olor a dulces recién
              hechos.
            </p>
          </div>
          {/* Photo cards: swipeable on a phone (as in the mock), a grid from md up. */}
          <ul className="-mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pt-1 pb-5 md:mx-0 md:grid md:grid-cols-2 md:gap-6 md:overflow-visible md:px-0 md:pb-0">
            {highlights.map((h) => {
              const Icon = h.icon;
              return (
                <li
                  key={h.title}
                  className="flex flex-[0_0_78%] snap-start flex-col rounded-[18px] border border-[#E5EAEE] bg-white p-6 shadow-[0_10px_30px_rgba(4,34,75,0.10)] md:flex-auto"
                >
                  <span className="mb-3 inline-flex size-[52px] items-center justify-center rounded-[14px] bg-[#EBF6FE] text-cyan">
                    <Icon aria-hidden className="size-[26px]" />
                  </span>
                  <h3 className={`${serif} text-[21px] font-bold text-blue`}>{h.title}</h3>
                  <p className="mt-2 text-[15px] text-[#545E67]">{h.body}</p>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* Banner ----------------------------------------------------------------- */}
      {banner && (
        <section
          aria-labelledby="banner-heading"
          className="relative flex min-h-[640px] items-end overflow-hidden text-white md:min-h-[560px]"
        >
          <Image
            src={banner.url}
            alt=""
            fill
            sizes="100vw"
            className="object-cover object-[30%_center] md:object-[center_15%]"
          />
          <div
            aria-hidden
            className="absolute inset-0 bg-[linear-gradient(180deg,rgba(4,34,75,0.35)_0%,rgba(4,34,75,0.6)_35%,rgba(4,34,75,0.9)_68%,#0F172A_100%)] md:bg-[linear-gradient(90deg,rgba(4,34,75,0.92)_0%,rgba(4,34,75,0.6)_42%,rgba(4,34,75,0)_75%)]"
          />
          <PhotoCredit credit={banner.credit} />
          <div className="relative z-[1] mx-auto w-full max-w-[1120px] px-5 pt-20 pb-14 md:px-6 md:py-20">
            <p className="text-[13px] font-bold tracking-[0.14em] text-yellow uppercase">
              Le Barcarès, Francia
            </p>
            <h2
              id="banner-heading"
              className={`${serif} mt-2.5 max-w-[560px] text-[clamp(30px,4.6vw,50px)] leading-[1.12] font-bold`}
            >
              Casetas, luces y el mar de fondo
            </h2>
            <p className="mt-3.5 max-w-[480px] text-[#E3EDF8]">
              El mercado navideño de Le Barcarès, junto al Mediterráneo y a dos horas en autocar
              desde Barcelona.
            </p>
          </div>
        </section>
      )}

      {/* Familia ---------------------------------------------------------------- */}
      <section aria-labelledby="familia-heading" className="py-14 md:py-[72px]">
        <div className="mx-auto grid max-w-[1120px] items-center gap-10 px-5 md:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14">
          <figure className="relative me-6 lg:me-0">
            <span
              aria-hidden
              className="absolute inset-6 -end-6 -bottom-6 rounded-[28px] bg-[#E3EDF8] lg:inset-y-6 lg:end-0 lg:start-6"
            />
            {tour?.image && (
              <Image
                src={tour.image.url}
                alt=""
                width={720}
                height={900}
                sizes="(min-width: 1128px) 45vw, 100vw"
                className="relative aspect-[4/5] w-full rounded-[28px] object-cover shadow-[0_10px_30px_rgba(4,34,75,0.10)]"
              />
            )}
          </figure>
          <div>
            <p className="text-[13px] font-bold tracking-[0.14em] text-cyan uppercase">
              Para todos
            </p>
            <h2
              id="familia-heading"
              className={`${serif} mt-2 text-[clamp(28px,4vw,40px)] leading-[1.15] font-bold text-blue`}
            >
              Para ir con niños, en pareja o con amigos
            </h2>
            <p className="mt-3 text-[#545E67]">
              No hace falta organizar nada: el autocar, la entrada y el guía van incluidos. Tú solo
              eliges qué caseta visitar primero.
            </p>
            <ul className="mt-5 space-y-1">
              {familyPoints.map((p) => (
                <li key={p} className="flex items-center gap-3 py-2 text-[16px] font-semibold">
                  <span className="flex size-[22px] shrink-0 items-center justify-center rounded-full bg-[#EBF6FE] text-cyan">
                    <Check aria-hidden className="size-3.5" strokeWidth={3} />
                  </span>
                  {p}
                </li>
              ))}
            </ul>
            <ButtonLink
              href={checkoutHref}
              size="lg"
              shape="pill"
              className="mt-7 min-h-[52px] px-6 font-bold bg-blue text-white hover:bg-blue-dark"
            >
              Reservar mi plaza
            </ButtonLink>
          </div>
        </div>
      </section>

      {/* El día hora a hora ---------------------------------------------------- */}
      <section aria-labelledby="dia-heading" className="bg-[#E3EDF8] py-14 md:py-[72px]">
        <div className="mx-auto max-w-[1120px] px-5 md:px-6">
          <div className="mb-8 max-w-[680px]">
            <p className="text-[13px] font-bold tracking-[0.14em] text-cyan uppercase">
              El día, hora a hora
            </p>
            <h2
              id="dia-heading"
              className={`${serif} mt-2 text-[clamp(28px,4vw,40px)] leading-[1.15] font-bold text-blue`}
            >
              De Barcelona al pueblo navideño y vuelta
            </h2>
            <p className="mt-3 text-[#545E67]">
              Salimos por la mañana, comemos junto al mar y volvemos de noche, con todas las luces
              encendidas.
            </p>
          </div>
          <ol className="relative m-0 max-w-[760px] list-none p-0 before:absolute before:top-2.5 before:bottom-2.5 before:start-[69px] before:w-0.5 before:bg-[#B5C3D7] md:before:start-[83px]">
            {plan.map((p) => (
              <li
                key={p.time}
                className="grid grid-cols-[56px_28px_1fr] items-start gap-2.5 py-3 md:grid-cols-[70px_28px_1fr] md:gap-3.5"
              >
                <time className="pt-0.5 text-end font-bold text-blue">{p.time}</time>
                <span
                  aria-hidden
                  className={`relative z-1 mx-auto mt-1 size-[18px] rounded-full border-4 ${
                    p.key ? "border-yellow bg-yellow" : "border-cyan bg-white"
                  }`}
                />
                <div>
                  <h3 className="text-[17px] font-bold text-[#0F172A]">{p.title}</h3>
                  <p className="mt-1 text-[15px] text-[#545E67]">{p.body}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="mt-4 text-[13px] text-[#545E67]">
            Horas orientativas: la salida y el regreso se confirman en el email de la reserva.
          </p>
        </div>
      </section>

      {/* Incluido / no incluido ----------------------------------------------- */}
      <section aria-labelledby="incluye-heading" className="py-14 md:py-[72px]">
        <div className="mx-auto max-w-[1120px] px-5 md:px-6">
          <div className="mb-8 max-w-[680px]">
            <p className="text-[13px] font-bold tracking-[0.14em] text-cyan uppercase">
              Sin sorpresas
            </p>
            <h2
              id="incluye-heading"
              className={`${serif} mt-2 text-[clamp(28px,4vw,40px)] leading-[1.15] font-bold text-blue`}
            >
              Qué incluye el precio
            </h2>
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            <div className="rounded-[18px] bg-[#EBF6FE] p-7">
              <h3 className="text-[14px] font-bold tracking-[0.12em] text-blue uppercase">
                Incluido
              </h3>
              <ul className="mt-4 list-none p-0">
                {included.map((i) => (
                  <li
                    key={i}
                    className="flex gap-3 border-b border-[#0F172A]/8 py-2.5 text-[15px] last:border-b-0"
                  >
                    <Check aria-hidden className="mt-0.5 size-[22px] shrink-0 text-cyan" />
                    {i}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-[18px] bg-[#F2F3F5] p-7">
              <h3 className="text-[14px] font-bold tracking-[0.12em] text-[#545E67] uppercase">
                No incluido
              </h3>
              <ul className="mt-4 list-none p-0">
                {notIncluded.map((i) => (
                  <li
                    key={i}
                    className="flex gap-3 border-b border-[#0F172A]/8 py-2.5 text-[15px] text-[#545E67] last:border-b-0"
                  >
                    <X aria-hidden className="mt-0.5 size-[22px] shrink-0 text-[#7E90A5]" />
                    {i}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <p className="mt-4 max-w-3xl text-[13px] text-[#545E67]">
            * Todo incluido se refiere a transporte y entrada al recinto. Las comidas, las
            atracciones y las compras van por tu cuenta.
          </p>
        </div>
      </section>

      {/* Punto de encuentro --------------------------------------------------- */}
      <section aria-labelledby="encuentro-heading" className="py-14 md:py-[72px]">
        <div className="mx-auto grid max-w-[1120px] items-center gap-7 px-5 md:px-6 lg:grid-cols-2">
          <div className="rounded-[18px] bg-[#0F172A] p-7 text-white md:p-8">
            <h2 id="encuentro-heading" className={`${serif} text-[26px] font-bold`}>
              Punto de encuentro
            </h2>
            <p className="mt-1.5 text-[#D6E2F2]">{meetingPoint}</p>
            <p className="mt-4 text-[15px] text-[#D6E2F2]">
              Salida{" "}
              <b className="text-yellow">
                {departure ? formatTime(departure.startsAt, locale) : "10:00"}
              </b>{" "}
              · Estamos 15 minutos antes para repartir los billetes.
            </p>
            <ButtonLink
              href={checkoutHref}
              size="lg"
              shape="pill"
              className="mt-5 min-h-[52px] px-6 font-bold bg-yellow text-[#0F172A] hover:bg-yellow/90"
            >
              Reservar mi plaza
            </ButtonLink>
            <p className="mt-4 text-xs text-white/60">
              Si vienes en coche, hay aparcamientos de pago en la zona.
            </p>
          </div>
          <div className="grid gap-3.5 sm:grid-cols-2">
            {tips.map((t) => (
              <div key={t.title} className="rounded-[14px] border border-[#E5EAEE] bg-white p-5">
                <p className="font-bold text-blue">{t.title}</p>
                <p className="mt-1 text-[14px] text-[#545E67]">{t.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Preguntas ------------------------------------------------------------ */}
      <section aria-labelledby="faq-heading" className="bg-[#F2F3F5] py-14 md:py-[72px]">
        <div className="mx-auto max-w-[1120px] px-5 md:px-6">
          <div className="max-w-[780px]">
            <p className="text-[13px] font-bold tracking-[0.14em] text-cyan uppercase">
              Dudas habituales
            </p>
            <h2
              id="faq-heading"
              className={`${serif} mt-2 text-[clamp(28px,4vw,40px)] leading-[1.15] font-bold text-blue`}
            >
              Preguntas frecuentes
            </h2>
            <div className="mt-7">
              {faqs.map((f) => (
                <details
                  key={f.q}
                  className="group mb-3 rounded-[14px] border border-[#E5EAEE] bg-white"
                >
                  <summary className="relative cursor-pointer list-none py-4.5 pe-14 ps-5 font-bold text-blue [&::-webkit-details-marker]:hidden">
                    {f.q}
                    <span
                      aria-hidden
                      className="absolute top-1/2 end-5 -translate-y-1/2 text-2xl leading-none font-medium text-cyan"
                    >
                      <span className="group-open:hidden">+</span>
                      <span className="hidden group-open:inline">–</span>
                    </span>
                  </summary>
                  <p className="m-0 px-5 pb-4.5 text-[#545E67]">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Reserva y pago ------------------------------------------------------- */}
      <section
        id="reservar"
        aria-labelledby="reservar-heading"
        className="bg-[linear-gradient(180deg,#5B1FE8_0%,#0F172A_100%)] py-14 text-white md:py-[72px]"
      >
        <div className="mx-auto grid max-w-[1120px] items-start gap-10 px-5 md:px-6 lg:grid-cols-2">
          <div>
            <p className="text-[13px] font-bold tracking-[0.14em] text-yellow uppercase">
              Plazas limitadas
            </p>
            <h2
              id="reservar-heading"
              className={`${serif} mt-2.5 text-[clamp(30px,4.4vw,46px)] leading-[1.12] font-bold`}
            >
              Reserva tu plaza y paga con tarjeta
            </h2>
            <p className="mt-3.5 max-w-[520px] text-[#D6E2F2]">
              Eliges cuántas personas venís y pagas con tarjeta en la pasarela segura del banco. El
              ticket con código QR llega por email en cuanto se autoriza el pago.
            </p>
            <ul className="mt-6 space-y-2.5 text-[15px] text-[#D6E2F2]">
              <li className="flex items-center gap-2.5">
                <ShieldCheck aria-hidden className="size-4 shrink-0 text-yellow" />
                Pago seguro con tarjeta (Redsys, PAYCOMET o Stripe)
              </li>
              <li className="flex items-center gap-2.5">
                <CreditCard aria-hidden className="size-4 shrink-0 text-yellow" />
                Confirmación y ticket por email al momento
              </li>
              <li className="flex items-center gap-2.5">
                <CalendarDays aria-hidden className="size-4 shrink-0 text-yellow" />
                {departure ? dayLabel : "Domingo 27 de diciembre de 2026"}
              </li>
            </ul>
          </div>

          {/* Payment card: a native GET form, so it works without JavaScript.
              The option labels carry the total, so the group sees the price
              before the checkout. */}
          <div className="rounded-[18px] bg-white p-6 text-[#0F172A] shadow-[0_20px_50px_rgba(0,0,0,0.25)] md:p-7">
            <h3 className={`${serif} text-[22px] font-bold text-blue`}>Tu reserva</h3>
            <p className="mt-1 text-[14px] text-[#545E67]">
              {departure ? dayLabel : "Domingo 27 de diciembre de 2026"} ·{" "}
              {departure ? formatTime(departure.startsAt, locale) : "10:00"}
            </p>
            {departure ? (
              <form action={localizePath("/reservar", locale)} method="get" className="mt-5">
                <input type="hidden" name="salida" value={departure.id} />
                <label
                  htmlFor="personas"
                  className="mb-1.5 block text-[13px] font-semibold text-[#545E67]"
                >
                  Personas
                </label>
                <select
                  id="personas"
                  name="personas"
                  defaultValue="2"
                  className="mb-4 min-h-12 w-full rounded-xl border-[1.5px] border-[#BEC8D2] bg-white px-3.5 text-[#0F172A]"
                >
                  {Array.from({ length: maxTravellers }, (_, i) => i + 1).map((n) => (
                    <option key={n} value={n}>
                      {n === 1 ? "1 persona" : `${n} personas`} ·{" "}
                      {formatPrice(priceCents * n, locale)}
                    </option>
                  ))}
                </select>
                <dl className="border-t border-[#E5EAEE] text-[14px]">
                  <div className="flex justify-between gap-4 py-2.5">
                    <dt className="text-[#545E67]">Precio por persona</dt>
                    <dd className="font-semibold">{formatPrice(priceCents, locale)}</dd>
                  </div>
                  <div className="flex justify-between gap-4 py-2.5">
                    <dt className="text-[#545E67]">Plazas libres</dt>
                    <dd className="font-semibold">{departure.seatsLeft}</dd>
                  </div>
                  <div className="flex justify-between gap-4 py-2.5">
                    <dt className="text-[#545E67]">Punto de encuentro</dt>
                    <dd className="max-w-[60%] text-end font-semibold">{meetingPoint}</dd>
                  </div>
                </dl>
                <button
                  type="submit"
                  className="mt-4 min-h-[52px] w-full rounded-full bg-yellow px-6 text-[16px] font-bold text-[#0F172A] shadow-[0_8px_20px_rgba(252,185,44,0.35)] transition-transform hover:-translate-y-px"
                >
                  Pagar con tarjeta
                </button>
                <p className="mt-3 text-center text-[12px] text-[#545E67]">
                  Te llevamos a la pasarela segura del banco. Sin cargos de gestión.
                </p>
              </form>
            ) : (
              <div className="mt-5">
                <p className="text-[14px] text-[#545E67]">
                  Esta salida todavía no tiene plazas abiertas. Mira las fechas disponibles y elige
                  la que te venga mejor.
                </p>
                <ButtonLink
                  href={tour ? `/excursiones/${tour.slug}` : "/ofertas-de-viajes"}
                  size="lg"
                  shape="pill"
                  className="mt-4 w-full"
                >
                  Ver fechas disponibles
                </ButtonLink>
              </div>
            )}
            {tour && (
              <p className="mt-4 text-center text-[14px]">
                <Link
                  href={`/excursiones/${tour.slug}`}
                  className="font-semibold text-cyan underline underline-offset-2"
                >
                  Ver todos los detalles de la excursión
                </Link>
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Barra fija en el móvil ------------------------------------------------ */}
      <div
        data-sticky-cta="md"
        className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-3 bg-white px-4 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] shadow-[0_-6px_24px_rgba(4,34,75,0.15)] md:hidden"
      >
        <p>
          <b className={`${serif} block text-[24px] leading-none font-bold text-blue`}>
            {formatPrice(priceCents, locale)}
          </b>
          <small className="block text-[12px] leading-tight text-[#545E67]">
            por persona · todo incluido
          </small>
        </p>
        <ButtonLink
          href={checkoutHref}
          size="md"
          shape="pill"
          className="min-h-12 px-5 font-bold bg-yellow text-[#0F172A] hover:bg-yellow/90"
        >
          Reservar plaza
        </ButtonLink>
      </div>
    </div>
  );
}
