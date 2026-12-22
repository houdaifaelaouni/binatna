import Image from "next/image";
import QRCode from "qrcode";
import { CalendarDays, Download, MapPin, Navigation, Ticket, Wallet } from "lucide-react";
import { TicketMotion } from "@/components/home/ticket-motion";
import { Logo } from "@/components/brand/logo";
import type { TicketLine } from "@/lib/booking/passengers";
import { checkinUrl } from "@/lib/tickets/codes";
import type { PassengerTicket } from "@/lib/tickets/display";
import { meetingMapHref, meetingText } from "@/lib/tickets/maps";
import type { Locale } from "@/lib/i18n/config";
import { createT } from "@/lib/i18n/translate";
import { formatDateLong, formatPrice, formatTime } from "@/lib/tours/format";

const BOARDING_MINUTES = 15;
/** Where the tear line sits: photo (13rem) + times strip (7rem). */
const PERF = "20rem";

/* Half-circle notches cut out at the tear line, like a real ticket. */
const mask = [
  `radial-gradient(circle 14px at 0 ${PERF}, #0000 97%, #000) left / 51% 100% no-repeat`,
  `radial-gradient(circle 14px at 100% ${PERF}, #0000 97%, #000) right / 51% 100% no-repeat`,
].join(", ");

/**
 * Stylised street map behind the meeting point (decorative, no map service):
 * Eixample-like grid, a park, the bus route and the pin.
 */
function MiniMap({ label }: { label: string }) {
  return (
    <div aria-hidden className="relative h-32 overflow-hidden bg-[#e7edf5]">
      <svg
        className="absolute inset-0 size-full"
        viewBox="0 0 400 128"
        preserveAspectRatio="xMidYMid slice"
      >
        <rect
          x="236"
          y="-20"
          width="140"
          height="90"
          rx="10"
          fill="#cfe6cf"
          transform="rotate(-12 300 30)"
        />
        <g stroke="#fff" strokeWidth="7" strokeLinecap="round" opacity=".95">
          {[-60, 0, 60, 120, 180, 240, 300, 360].map((x) => (
            <line key={`a${x}`} x1={x} y1="-10" x2={x + 120} y2="150" />
          ))}
          {[-80, -20, 40, 100, 160, 220, 280, 340, 400].map((x) => (
            <line key={`b${x}`} x1={x + 120} y1="-10" x2={x} y2="150" />
          ))}
        </g>
        <path
          d="M-10 112 C 70 104, 120 92, 170 74 S 250 52, 214 62"
          fill="none"
          stroke="#5B1FE8"
          strokeWidth="4"
          strokeDasharray="2 9"
          strokeLinecap="round"
        />
      </svg>
      <span className="absolute top-3 start-3 rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-ink shadow-sm">
        {label}
      </span>
      <span className="absolute top-[38%] start-[53%] -translate-x-1/2 -translate-y-full">
        <span className="absolute -bottom-1.5 left-1/2 size-7 -translate-x-1/2 rounded-full bg-blue/30 motion-safe:animate-ping" />
        <MapPin
          className="relative size-10 fill-blue text-white drop-shadow-md"
          strokeWidth={1.75}
        />
      </span>
    </div>
  );
}

/** One wallet button, black like the official badges. */
function WalletButton({
  href,
  label,
  download,
}: {
  href: string;
  label: string;
  download?: boolean;
}) {
  return (
    <a
      href={href}
      {...(download ? { download: true } : { rel: "nofollow" })}
      className="inline-flex min-h-12 flex-1 items-center justify-center gap-2.5 rounded-xl bg-black px-4 text-sm font-semibold text-white transition hover:bg-black/85 focus-visible:outline-2 focus-visible:outline-offset-2"
    >
      <Wallet aria-hidden className="size-5" />
      {label}
    </a>
  );
}

/**
 * The web e-ticket of ONE passenger on one trip: their name, their own QR
 * (boards only their seat) and their share of the price. The PDF and the
 * email draw the same ticket.
 */
export async function TicketCard({
  line,
  ticket,
  locale,
  index,
  bookingId,
  wallet,
}: {
  line: TicketLine;
  ticket: PassengerTicket;
  locale: Locale;
  /** Position on the page (the first photo loads with priority). */
  index: number;
  /** The booking whose link opened the page (wallet and PDF links use it as the key). */
  bookingId: string;
  wallet: { google: boolean; apple: boolean };
}) {
  const t = createT(locale);
  const { passenger, seat, of } = ticket;
  const boarding = new Date(Date.parse(line.startsAt) - BOARDING_MINUTES * 60_000).toISOString();
  const meeting = meetingText(line);
  const mapsHref = meetingMapHref(line);
  const qr = await QRCode.toString(checkinUrl(line.reference, seat), {
    type: "svg",
    margin: 0,
    errorCorrectionLevel: "M",
    color: { dark: "#0f1720", light: "#ffffff" },
  });
  const one = `id=${bookingId}&ref=${encodeURIComponent(line.reference)}&p=${seat}`;
  const walletHref = (kind: "google" | "apple") => `/reservar/ticket/wallet/${kind}?${one}`;
  const seatLabel = t("Billete {n} de {total}", { n: seat, total: of });
  const times: [string, string, boolean][] = [
    [t("Embarque"), formatTime(boarding, locale), true],
    [t("Salida"), formatTime(line.startsAt, locale), false],
    ...(line.endsAt
      ? [[t("Regreso"), `~${formatTime(line.endsAt, locale)}`, false] as [string, string, boolean]]
      : []),
  ];

  return (
    <TicketMotion
      className="mx-auto w-full max-w-xl rounded-[2.25rem] bg-[#e9eef5] p-2.5 sm:p-4"
      float={false}
    >
      <article
        className="overflow-hidden rounded-[1.75rem] bg-primary text-primary shadow-[0_24px_60px_-20px_rgba(4,34,75,.45)]"
        style={{ mask, WebkitMask: mask }}
        aria-label={`${t("Ticket {ref}", { ref: line.reference })} · ${seatLabel} · ${passenger.name}`}
      >
        {/* Photo header */}
        <header data-ticket-photo className="relative h-52 overflow-hidden bg-navy text-white">
          {line.coverUrl && (
            <Image
              src={line.coverUrl}
              alt=""
              fill
              sizes="(min-width: 640px) 576px, 100vw"
              className="object-cover"
              priority={index === 0}
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-navy via-navy/55 to-navy/10" />
          <div className="relative flex h-full flex-col justify-between p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2">
                <span className="flex h-9 items-center rounded-lg bg-white px-2 shadow-sm">
                  <Logo className="h-7 w-auto" />
                </span>
                <span className="rounded-full bg-mint px-2.5 py-1 text-xs font-bold tracking-wider text-navy">
                  E-TICKET
                </span>
              </span>
              {of > 1 && (
                <span className="rounded-full bg-white/15 px-2.5 py-1 text-xs font-semibold backdrop-blur">
                  {seat} / {of}
                </span>
              )}
            </div>
            <div>
              <h2 className="line-clamp-3 text-xl leading-tight font-semibold tracking-[-0.02em] text-balance sm:text-[1.75rem]">
                {line.title}
              </h2>
              <p className="mt-1.5 flex items-center gap-1.5 text-sm text-white/90 first-letter:uppercase">
                <CalendarDays aria-hidden className="size-4 shrink-0 text-mint" />
                <span className="first-letter:uppercase">
                  {formatDateLong(line.startsAt, locale)}
                </span>
              </p>
            </div>
          </div>
        </header>

        {/* Times: boarding, departure, return */}
        <div className="flex h-28 items-center px-5 sm:px-6">
          <ol className="relative grid w-full grid-flow-col items-center gap-2">
            <span
              aria-hidden
              className="absolute top-1/2 end-6 start-6 -z-0 border-t-2 border-dashed border-secondary"
            />
            {times.map(([label, value, accent], i) => (
              <li
                key={label}
                className={`relative flex flex-col ${i === 0 ? "items-start" : i === times.length - 1 ? "items-end" : "items-center"}`}
              >
                <span
                  className={`rounded-2xl px-3 py-2 text-center ${accent ? "bg-mint text-navy" : "bg-secondary text-primary"}`}
                >
                  <span className="block text-[0.6875rem] font-bold tracking-wider uppercase opacity-70">
                    {label}
                  </span>
                  <span className="block text-xl leading-none font-bold tabular-nums">{value}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>

        <div aria-hidden className="px-6">
          <span data-ticket-perf className="block border-t-2 border-dashed border-secondary" />
        </div>

        <div data-ticket-stub className="grid gap-6 px-5 pt-6 pb-6 sm:px-6">
          {/* QR + who */}
          <div className="flex items-center gap-4 sm:gap-5">
            <div
              className="size-28 shrink-0 rounded-2xl sm:size-32 bg-white p-2.5 ring-1 ring-secondary [&_svg]:size-full"
              role="img"
              aria-label={t("Código QR de embarque")}
              dangerouslySetInnerHTML={{ __html: qr }}
            />
            <dl className="grid min-w-0 flex-1 gap-3">
              <div>
                <dt className="text-xs font-semibold tracking-wide text-quaternary uppercase">
                  {t("Referencia")}
                </dt>
                <dd className="font-mono text-xl font-bold tracking-tight whitespace-nowrap text-blue sm:text-2xl">
                  {line.reference}
                </dd>
              </div>
              <div className="flex gap-6">
                <div className="min-w-0">
                  <dt className="text-xs font-semibold tracking-wide text-quaternary uppercase">
                    {t("Pasajero")}
                  </dt>
                  <dd className="truncate font-semibold">{passenger.name}</dd>
                  {passenger.documentId && (
                    <dd className="truncate text-sm text-tertiary">{passenger.documentId}</dd>
                  )}
                </div>
                <div className="shrink-0">
                  <dt className="text-xs font-semibold tracking-wide text-quaternary uppercase">
                    {t("Billete")}
                  </dt>
                  <dd className="flex items-center gap-1 font-semibold whitespace-nowrap">
                    <Ticket aria-hidden className="size-4 text-quaternary" />
                    {seat}/{of}
                  </dd>
                </div>
              </div>
              <div>
                <dt className="text-xs font-semibold tracking-wide text-quaternary uppercase">
                  {t("Precio por persona")}
                </dt>
                <dd className="text-sm font-semibold">
                  {formatPrice(ticket.priceCents, locale)}
                  {ticket.cashCents > 0 && (
                    <span className="mt-1 block w-fit rounded-lg bg-mint px-2 py-0.5 text-xs font-bold text-navy">
                      {t("Pagado {paid} · efectivo al subir {cash}", {
                        paid: formatPrice(ticket.onlineCents, locale),
                        cash: formatPrice(ticket.cashCents, locale),
                      })}
                    </span>
                  )}
                </dd>
              </div>
            </dl>
          </div>
          <p className="-mt-3 text-xs text-tertiary">
            {t("Muestra este QR al subir al bus. Llega {n} minutos antes.", {
              n: BOARDING_MINUTES,
            })}
          </p>

          {/* Meeting point + Google Maps */}
          <section className="overflow-hidden rounded-2xl ring-1 ring-secondary">
            <a href={mapsHref} target="_blank" rel="noopener" tabIndex={-1} aria-hidden>
              <MiniMap label={meeting.split(/[,.(]/)[0]} />
            </a>
            <div className="grid gap-3 p-4">
              <div>
                <p className="text-xs font-semibold tracking-wide text-quaternary uppercase">
                  {t("Punto de encuentro")}
                </p>
                <p className="mt-0.5 font-medium">{meeting}</p>
              </div>
              <a
                href={mapsHref}
                target="_blank"
                rel="noopener"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-blue px-4 font-semibold text-white transition hover:bg-blue-dark focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                <Navigation aria-hidden className="size-5" />
                {t("Abrir en Google Maps")}
              </a>
            </div>
          </section>

          {/* This passenger's ticket alone, as a PDF. */}
          <a
            href={`/reservar/ticket/pdf?${one}`}
            download
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-mint px-4 font-semibold text-navy transition hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <Download aria-hidden className="size-5" />
            {t("Descargar billete {n} (PDF)", { n: seat })}
          </a>

          {(wallet.apple || wallet.google) && (
            <div className="flex flex-col gap-2.5 sm:flex-row">
              {wallet.apple && (
                <WalletButton
                  href={walletHref("apple")}
                  label={t("Añadir a Apple Wallet")}
                  download
                />
              )}
              {wallet.google && (
                <WalletButton href={walletHref("google")} label={t("Añadir a Google Wallet")} />
              )}
            </div>
          )}
        </div>
      </article>
    </TicketMotion>
  );
}
