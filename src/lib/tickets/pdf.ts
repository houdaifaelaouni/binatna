import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import {
  PDFDocument,
  PDFString,
  StandardFonts,
  appendBezierCurve,
  clip,
  closePath,
  degrees,
  endPath,
  lineTo,
  moveTo,
  popGraphicsState,
  pushGraphicsState,
  rgb,
  type PDFFont,
  type PDFPage,
} from "pdf-lib";
import QRCode from "qrcode";
import type { TicketBundle, TicketLine } from "@/lib/booking/passengers";
import { passengerTickets, type PassengerTicket } from "./display";
import { site } from "@/lib/site";
import { siteUrl } from "@/lib/seo/site-url";
import { checkinUrl } from "./codes";
import { formatPrice } from "@/lib/tours/format";
import { meetingMapHref, meetingText } from "./maps";
import { formatTime } from "@/lib/tours/format";

/*
 * The e-ticket as a PDF (2026-12-07 redesign): the trip's photo under a navy
 * fade with the title and date, the boarding / departure / return times, a
 * tear line, then the stub with the check-in QR. A second card shows the
 * meeting point on a small drawn map with a clickable "Abrir en Google Maps"
 * button; a third lists the passengers, what to know and, when the keys
 * exist, the Apple / Google Wallet buttons. Pure pdf-lib.
 *
 * Since 2026-12-22: one A4 page per PASSENGER (never several names on one
 * ticket). Each page has that passenger's own QR (boards only their seat),
 * "Billete X de N" and the price per person.
 */

// Binatna palette: navy #0F172A, lilac #5B1FE8 (brand), mint #10B981 (accent).
const NAVY = rgb(0x0f / 255, 0x17 / 255, 0x2a / 255);
const BLUE = rgb(0x5b / 255, 0x1f / 255, 0xe8 / 255);
const YELLOW = rgb(0x10 / 255, 0xb9 / 255, 0x81 / 255);
const INK = rgb(0x0f / 255, 0x17 / 255, 0x20 / 255);
const MUTED = rgb(0x54 / 255, 0x5e / 255, 0x67 / 255);
const LINE = rgb(0xd5 / 255, 0xdb / 255, 0xe1 / 255);
const PAGE_BG = rgb(0xf1 / 255, 0xf5 / 255, 0xf9 / 255);
const SOFT = rgb(0xf8 / 255, 0xfa / 255, 0xfc / 255);
const MAP_BG = rgb(0xe7 / 255, 0xed / 255, 0xf5 / 255);
const PARK = rgb(0xcf / 255, 0xe6 / 255, 0xcf / 255);
const WHITE = rgb(1, 1, 1);
const BLACK = rgb(0, 0, 0);

const W = 595.28;
const H = 841.89;
const M = 36; // page margin
const CW = W - M * 2; // card width
const R = 18; // card corner radius
const PAD = 22;
const BOARDING_MINUTES = 15;
const TZ = "Europe/Madrid";

/** Standard PDF fonts are WinAnsi only: keep Latin-1 + common punctuation. */
export function pdfSafe(value: string): string {
  return value
    .normalize("NFC")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/…/g, "...")
    .replace(/[^\x20-\x7e\xa0-\xff€·]/g, "");
}

function wrap(text: string, font: PDFFont, size: number, max: number): string[] {
  const words = pdfSafe(text).split(" ");
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(next, size) <= max) current = next;
    else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/** Shrinks text until it fits, then cuts it with "...". */
function fit(text: string, font: PDFFont, size: number, max: number, min = 8) {
  let t = pdfSafe(text);
  let s = size;
  while (s > min && font.widthOfTextAtSize(t, s) > max) s -= 0.5;
  while (t.length > 4 && font.widthOfTextAtSize(t, s) > max) t = `${t.slice(0, -4)}...`;
  return { text: t, size: s };
}

const longDate = (iso: string) => {
  const d = new Intl.DateTimeFormat("es-ES", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: TZ,
  }).format(new Date(iso));
  return d.charAt(0).toUpperCase() + d.slice(1);
};

function boxPath(width: number, height: number, r = R): string {
  return `M ${r} 0 H ${width - r} A ${r} ${r} 0 0 1 ${width} ${r} V ${height - r} A ${r} ${r} 0 0 1 ${width - r} ${height} H ${r} A ${r} ${r} 0 0 1 0 ${height - r} V ${r} A ${r} ${r} 0 0 1 ${r} 0 Z`;
}

const K = 0.5523;
/**
 * Clips what is drawn next to a rounded rectangle (PDF coordinates, x/y =
 * bottom-left). `r` per corner: [top-left, top-right, bottom-right, bottom-left].
 */
function clipRounded(
  page: PDFPage,
  x: number,
  y: number,
  w: number,
  h: number,
  [tl, tr, br, bl]: [number, number, number, number],
) {
  page.pushOperators(
    pushGraphicsState(),
    moveTo(x + bl, y),
    lineTo(x + w - br, y),
    appendBezierCurve(x + w - br + br * K, y, x + w, y + br - br * K, x + w, y + br),
    lineTo(x + w, y + h - tr),
    appendBezierCurve(x + w, y + h - tr + tr * K, x + w - tr + tr * K, y + h, x + w - tr, y + h),
    lineTo(x + tl, y + h),
    appendBezierCurve(x + tl - tl * K, y + h, x, y + h - tl + tl * K, x, y + h - tl),
    lineTo(x, y + bl),
    appendBezierCurve(x, y + bl - bl * K, x + bl - bl * K, y, x + bl, y),
    closePath(),
    clip(),
    endPath(),
  );
}
const unclip = (page: PDFPage) => page.pushOperators(popGraphicsState());

/** A clickable area that opens a URL. */
function link(
  doc: PDFDocument,
  page: PDFPage,
  url: string,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const annot = doc.context.register(
    doc.context.obj({
      Type: "Annot",
      Subtype: "Link",
      Rect: [x, y, x + w, y + h],
      Border: [0, 0, 0],
      A: { Type: "Action", S: "URI", URI: PDFString.of(url) },
    }),
  );
  page.node.addAnnot(annot);
}

/** The owner's logo, exactly as supplied: from disk, else from the site itself. */
export async function logoBytes(): Promise<Uint8Array | null> {
  try {
    return await readFile(path.join(process.cwd(), "public/brand/binatna-logo.png"));
  } catch {
    try {
      const res = await fetch(`${siteUrl()}/brand/binatna-logo.png`);
      return res.ok ? new Uint8Array(await res.arrayBuffer()) : null;
    } catch {
      return null;
    }
  }
}

/**
 * The trip's cover photo for the header: local files from /public, remote
 * ones through the site's image optimizer as a 1200px JPEG. Null when it
 * cannot be read: the header is then plain navy.
 */
type Cover = { bytes: Uint8Array; png: boolean } | null;
/** Photos already fetched for this PDF run (every passenger page uses the same one). */
type CoverCache = Map<string, Promise<Cover>>;

function cachedCover(cache: CoverCache, url: string | null): Promise<Cover> {
  if (!url) return Promise.resolve(null);
  let hit = cache.get(url);
  if (!hit) {
    hit = coverBytes(url);
    cache.set(url, hit);
  }
  return hit;
}

async function coverBytes(url: string | null): Promise<Cover> {
  if (!url) return null;
  const kind = (b: Uint8Array) =>
    b[0] === 0xff && b[1] === 0xd8
      ? { bytes: b, png: false }
      : b[0] === 0x89 && b[1] === 0x50
        ? { bytes: b, png: true }
        : null;
  try {
    if (url.startsWith("/") && !url.startsWith("//")) {
      const file = path.join(process.cwd(), "public", decodeURIComponent(url.split("?")[0]));
      if (file.startsWith(path.join(process.cwd(), "public"))) {
        const local = await readFile(file).catch(() => null);
        if (local) return kind(local);
      }
    }
    const absolute = url.startsWith("/") ? `${siteUrl()}${url}` : url;
    for (const src of [
      `${siteUrl()}/_next/image?url=${encodeURIComponent(url)}&w=1200&q=70`,
      absolute,
    ]) {
      const res = await fetch(src, { headers: { Accept: "image/jpeg,image/png" } }).catch(
        () => null,
      );
      if (!res?.ok) continue;
      const bytes = new Uint8Array(await res.arrayBuffer());
      if (bytes.length > 4_000_000) continue;
      const k = kind(bytes);
      if (k) return k;
    }
  } catch {
    // no photo, plain header
  }
  return null;
}

type Fonts = { regular: PDFFont; bold: PDFFont };
type Img = Awaited<ReturnType<PDFDocument["embedPng"]>>;
export type PdfWallet = { google: boolean; apple: boolean };

function label(page: PDFPage, fonts: Fonts, text: string, x: number, y: number, color = MUTED) {
  page.drawText(pdfSafe(text.toUpperCase()), { x, y, size: 7.5, font: fonts.bold, color });
}

/** Pill-shaped button with centred text and an optional link. */
function button(
  doc: PDFDocument,
  page: PDFPage,
  fonts: Fonts,
  o: {
    x: number;
    y: number;
    w: number;
    h: number;
    text: string;
    bg: typeof BLUE;
    fg: typeof WHITE;
    url: string;
    size?: number;
  },
) {
  page.drawSvgPath(boxPath(o.w, o.h, o.h / 2), { x: o.x, y: o.y + o.h, color: o.bg });
  const size = o.size ?? 10.5;
  const t = pdfSafe(o.text);
  page.drawText(t, {
    x: o.x + (o.w - fonts.bold.widthOfTextAtSize(t, size)) / 2,
    y: o.y + (o.h - size * 0.7) / 2,
    size,
    font: fonts.bold,
    color: o.fg,
  });
  link(doc, page, o.url, o.x, o.y, o.w, o.h);
}

/** Map pin: tip at (x, y) in PDF coordinates. */
function pin(page: PDFPage, x: number, y: number, scale = 1) {
  page.drawCircle({ x, y: y + 1, size: 9 * scale, color: BLUE, opacity: 0.18 });
  page.drawSvgPath(
    `M 0 0 L ${-8 * scale} ${-15 * scale} A ${10 * scale} ${10 * scale} 0 1 1 ${8 * scale} ${-15 * scale} Z`,
    {
      x,
      y,
      color: BLUE,
      borderColor: WHITE,
      borderWidth: 1.5,
    },
  );
  page.drawCircle({ x, y: y + 21 * scale, size: 3.8 * scale, color: WHITE });
}

/** Stylised street map (decorative): grid, park, dashed bus route and the pin. */
function miniMap(
  page: PDFPage,
  fonts: Fonts,
  x: number,
  y: number,
  w: number,
  h: number,
  name: string,
) {
  clipRounded(page, x, y, w, h, [R, 0, 0, R]);
  page.drawRectangle({ x, y, width: w, height: h, color: MAP_BG });
  page.drawSvgPath("M 0 0 H 120 V 70 H 0 Z", {
    x: x + w * 0.55,
    y: y + h - 8,
    color: PARK,
    rotate: degrees(12),
  });
  for (let i = -6; i < 12; i++) {
    const sx = x + i * 34;
    page.drawLine({
      start: { x: sx, y: y - 5 },
      end: { x: sx + h * 0.75, y: y + h + 5 },
      thickness: 5,
      color: WHITE,
      opacity: 0.95,
    });
    page.drawLine({
      start: { x: sx + h * 0.75, y: y - 5 },
      end: { x: sx, y: y + h + 5 },
      thickness: 5,
      color: WHITE,
      opacity: 0.95,
    });
  }
  const px = x + w * 0.55;
  const py = y + h * 0.42;
  for (let t = 0; t < 1; t += 0.06) {
    const qx = x + 6 + (px - x - 6) * t;
    const qy = y + 14 + (py - y - 14) * Math.sin((t * Math.PI) / 2);
    page.drawCircle({ x: qx, y: qy, size: 1.6, color: BLUE });
  }
  pin(page, px, py, 1.15);
  const chip = fit(name, fonts.bold, 8.5, w - 30);
  const cw = fonts.bold.widthOfTextAtSize(chip.text, chip.size) + 16;
  page.drawSvgPath(boxPath(cw, 18, 9), { x: x + 10, y: y + h - 10, color: WHITE });
  page.drawText(chip.text, {
    x: x + 18,
    y: y + h - 22.5,
    size: chip.size,
    font: fonts.bold,
    color: INK,
  });
  unclip(page);
}

async function drawTicket(
  doc: PDFDocument,
  fonts: Fonts,
  logo: Img | null,
  bundle: TicketBundle,
  line: TicketLine,
  ticket: PassengerTicket,
  wallet: PdfWallet,
  covers: CoverCache,
) {
  const page = doc.addPage([W, H]);
  page.drawRectangle({ x: 0, y: 0, width: W, height: H, color: PAGE_BG });
  const Y = (fromTop: number) => H - fromTop; // measure from the top of the page
  // This page is one passenger's ticket: only their name and their QR.
  const passengers = [ticket.passenger];
  const holder = ticket.passenger.name;
  const boarding = new Date(Date.parse(line.startsAt) - BOARDING_MINUTES * 60_000).toISOString();
  const meeting = meetingText(line);
  const mapsHref = meetingMapHref(line);
  const ticketUrl = `${siteUrl()}/reservar/ticket?id=${bundle.booking.id}`;
  const left = M + PAD;
  const innerW = CW - PAD * 2;

  // ===== Card 1: photo header, times, tear line, QR stub =====
  const PHOTO = passengers.length > 12 ? 140 : 168;
  const TIMES = 78;
  const STUB = 146;
  const c1Top = M;
  const c1H = PHOTO + TIMES + STUB;
  const perfY = c1Top + PHOTO + TIMES;
  page.drawSvgPath(boxPath(CW, c1H), { x: M, y: Y(c1Top), color: WHITE });

  // Photo with a navy fade so the white title always reads.
  clipRounded(page, M, Y(c1Top + PHOTO), CW, PHOTO, [R, R, 0, 0]);
  page.drawRectangle({ x: M, y: Y(c1Top + PHOTO), width: CW, height: PHOTO, color: NAVY });
  const cover = await cachedCover(covers, line.coverUrl);
  if (cover) {
    try {
      const img = cover.png ? await doc.embedPng(cover.bytes) : await doc.embedJpg(cover.bytes);
      const s = Math.max(CW / img.width, PHOTO / img.height);
      const iw = img.width * s;
      const ih = img.height * s;
      page.drawImage(img, {
        x: M + (CW - iw) / 2,
        y: Y(c1Top + PHOTO) + (PHOTO - ih) / 2,
        width: iw,
        height: ih,
      });
    } catch {
      // unreadable photo: navy header
    }
  }
  // Navy fade: overlapping bands, each from its line down to the bottom, so the
  // opacity builds up smoothly with no visible seams.
  const bands = 40;
  for (let i = 0; i < bands; i++) {
    const from = (PHOTO * i) / bands;
    page.drawRectangle({
      x: M,
      y: Y(c1Top + PHOTO),
      width: CW,
      height: PHOTO - from,
      color: NAVY,
      opacity: i === 0 ? 0.12 : 0.045,
    });
  }
  unclip(page);

  // Logo chip + E-TICKET pill.
  if (logo) {
    const lh = 30;
    const lw = (logo.width / logo.height) * lh;
    page.drawSvgPath(boxPath(lw + 14, lh + 10, 9), { x: left, y: Y(c1Top + 16), color: WHITE });
    page.drawImage(logo, { x: left + 7, y: Y(c1Top + 16 + lh + 5), width: lw, height: lh });
  } else {
    page.drawText(site.name, {
      x: left,
      y: Y(c1Top + 40),
      size: 18,
      font: fonts.bold,
      color: WHITE,
    });
  }
  const pill = `BILLETE${ticket.of > 1 ? `  ${ticket.seat}/${ticket.of}` : ""}`;
  const pw = fonts.bold.widthOfTextAtSize(pill, 9) + 20;
  page.drawSvgPath(boxPath(pw, 20, 10), { x: M + CW - PAD - pw, y: Y(c1Top + 20), color: YELLOW });
  page.drawText(pill, {
    x: M + CW - PAD - pw + 10,
    y: Y(c1Top + 33.5),
    size: 9,
    font: fonts.bold,
    color: INK,
  });

  // Title + date over the photo.
  const titleLines = wrap(line.title, fonts.bold, 21, innerW).slice(0, 2);
  titleLines.forEach((t, i) =>
    page.drawText(t, {
      x: left,
      y: Y(c1Top + PHOTO - 40 - (titleLines.length - 1 - i) * 24),
      size: 21,
      font: fonts.bold,
      color: WHITE,
    }),
  );
  page.drawCircle({ x: left + 3, y: Y(c1Top + PHOTO - 26.8), size: 3, color: YELLOW });
  page.drawText(pdfSafe(longDate(line.startsAt)), {
    x: left + 12,
    y: Y(c1Top + PHOTO - 23),
    size: 10.5,
    font: fonts.regular,
    color: WHITE,
  });

  // Times strip: Embarque (yellow) - - - Salida - - - Regreso.
  const times: [string, string, boolean][] = [
    ["Embarque", formatTime(boarding), true],
    ["Salida", formatTime(line.startsAt), false],
    ...(line.endsAt
      ? [["Regreso aprox.", formatTime(line.endsAt), false] as [string, string, boolean]]
      : []),
  ];
  const tileW = 112;
  const tileH = 46;
  const tTop = c1Top + PHOTO + (TIMES - tileH) / 2;
  const slots = times.length;
  const gap = (innerW - tileW * slots) / Math.max(slots - 1, 1);
  const midY = Y(tTop + tileH / 2);
  for (let x = left + tileW; x < left + innerW - tileW; x += 8) {
    page.drawLine({
      start: { x, y: midY },
      end: { x: x + 4, y: midY },
      thickness: 1.4,
      color: LINE,
    });
  }
  times.forEach(([k, v, accent], i) => {
    const x = left + i * (tileW + gap);
    page.drawSvgPath(boxPath(tileW, tileH, 12), { x, y: Y(tTop), color: accent ? YELLOW : SOFT });
    const kw = fonts.bold.widthOfTextAtSize(pdfSafe(k.toUpperCase()), 7.5);
    page.drawText(pdfSafe(k.toUpperCase()), {
      x: x + (tileW - kw) / 2,
      y: Y(tTop + 15),
      size: 7.5,
      font: fonts.bold,
      color: accent ? INK : MUTED,
    });
    const vw = fonts.bold.widthOfTextAtSize(v, 18);
    page.drawText(v, {
      x: x + (tileW - vw) / 2,
      y: Y(tTop + 36),
      size: 18,
      font: fonts.bold,
      color: INK,
    });
  });

  // Tear line with notches.
  for (let x = M + 18; x < M + CW - 18; x += 9) {
    page.drawLine({
      start: { x, y: Y(perfY) },
      end: { x: x + 4.5, y: Y(perfY) },
      thickness: 1.2,
      color: LINE,
    });
  }
  page.drawCircle({ x: M, y: Y(perfY), size: 12, color: PAGE_BG });
  page.drawCircle({ x: M + CW, y: Y(perfY), size: 12, color: PAGE_BG });

  // Stub: QR + reference, passenger, travellers, email.
  const qrSize = 112;
  const qrTop = perfY + (STUB - qrSize) / 2;
  page.drawSvgPath(boxPath(qrSize + 12, qrSize + 12, 12), {
    x: left - 6,
    y: Y(qrTop - 6),
    color: WHITE,
    borderColor: LINE,
    borderWidth: 0.8,
  });
  const qr = await QRCode.toBuffer(checkinUrl(line.reference, ticket.seat), {
    type: "png",
    margin: 0,
    width: 360,
    errorCorrectionLevel: "M",
    color: { dark: "#0f1720", light: "#ffffff" },
  });
  page.drawImage(await doc.embedPng(qr), {
    x: left,
    y: Y(qrTop + qrSize),
    width: qrSize,
    height: qrSize,
  });
  const sx = left + qrSize + 26;
  const sw = M + CW - PAD - sx;
  label(page, fonts, "Referencia", sx, Y(qrTop + 6));
  page.drawText(pdfSafe(line.reference), {
    x: sx,
    y: Y(qrTop + 30),
    size: 22,
    font: fonts.bold,
    color: BLUE,
  });
  label(page, fonts, "Pasajero", sx, Y(qrTop + 50));
  const who = ticket.passenger.documentId ? `${holder}  ·  ${ticket.passenger.documentId}` : holder;
  const hn = fit(who, fonts.bold, 12.5, sw * 0.68);
  page.drawText(hn.text, { x: sx, y: Y(qrTop + 66), size: hn.size, font: fonts.bold, color: INK });
  label(page, fonts, "Billete", sx + sw * 0.72, Y(qrTop + 50));
  page.drawText(`${ticket.seat} de ${ticket.of}`, {
    x: sx + sw * 0.72,
    y: Y(qrTop + 66),
    size: 12.5,
    font: fonts.bold,
    color: INK,
  });
  // Price per person: what this seat paid online and, for deposit bookings,
  // the cash left to pay when boarding (the customer and the driver see it).
  const cash = ticket.cashCents;
  label(page, fonts, "Precio por persona (IVA incluido)", sx, Y(qrTop + 86));
  if (cash > 0) {
    const paidTxt = pdfSafe(
      `${formatPrice(ticket.priceCents)} · pagado ${formatPrice(ticket.onlineCents)} · `,
    );
    page.drawText(paidTxt, {
      x: sx,
      y: Y(qrTop + 101),
      size: 10.5,
      font: fonts.regular,
      color: INK,
    });
    const pillTxt = pdfSafe(`Efectivo al subir: ${formatPrice(cash)}`);
    const px = sx + fonts.regular.widthOfTextAtSize(paidTxt, 10.5) + 2;
    const pw = fonts.bold.widthOfTextAtSize(pillTxt, 10.5) + 14;
    page.drawSvgPath(boxPath(pw, 17, 8.5), { x: px, y: Y(qrTop + 89.5), color: YELLOW });
    page.drawText(pillTxt, {
      x: px + 7,
      y: Y(qrTop + 101),
      size: 10.5,
      font: fonts.bold,
      color: NAVY,
    });
  } else {
    const paid = `${formatPrice(ticket.priceCents)} · pagado`;
    page.drawText(pdfSafe(paid), {
      x: sx,
      y: Y(qrTop + 101),
      size: 10.5,
      font: fonts.bold,
      color: INK,
    });
  }
  page.drawText(pdfSafe(`Muestra este QR al subir al bus · llega ${BOARDING_MINUTES} min antes`), {
    x: sx,
    y: Y(qrTop + qrSize + 2),
    size: 8,
    font: fonts.regular,
    color: MUTED,
  });

  // ===== Card 2: meeting point + Google Maps =====
  const GAP = 12;
  const c2Top = c1Top + c1H + GAP;
  const mapW = 196;
  const mx = M + mapW + 20;
  const mw = M + CW - PAD - mx;
  const mLines = wrap(meeting, fonts.bold, 11.5, mw).slice(0, 3);
  // Tall enough that the address never touches the Maps button below it.
  const c2H = Math.max(122, 42 + (mLines.length - 1) * 15 + 14 + 32 + 18);
  page.drawSvgPath(boxPath(CW, c2H), { x: M, y: Y(c2Top), color: WHITE });
  miniMap(page, fonts, M, Y(c2Top + c2H), mapW, c2H, meeting.split(/[,.(]/)[0]);
  link(doc, page, mapsHref, M, Y(c2Top + c2H), mapW, c2H);
  label(page, fonts, "Punto de encuentro", mx, Y(c2Top + 24));
  mLines.forEach((t, i) =>
    page.drawText(t, {
      x: mx,
      y: Y(c2Top + 42 + i * 15),
      size: 11.5,
      font: fonts.bold,
      color: INK,
    }),
  );
  button(doc, page, fonts, {
    x: mx,
    y: Y(c2Top + c2H - 18),
    w: Math.min(mw, 220),
    h: 32,
    text: "Abrir en Google Maps  >",
    bg: BLUE,
    fg: WHITE,
    url: mapsHref,
  });

  // ===== Card 3: passengers, before you go, wallet =====
  const c3Top = c2Top + c2H + GAP;
  const cols =
    passengers.length > 15 ? 4 : passengers.length > 8 ? 3 : passengers.length > 4 ? 2 : 1;
  const rowsN = Math.ceil(passengers.length / cols);
  const rowH = rowsN > 6 ? 15 : 18;
  const tips = [
    `Llega al punto de encuentro ${BOARDING_MINUTES} minutos antes de la salida.`,
    "Este QR es solo para este pasajero: cada pasajero muestra el suyo al subir.",
    "Lleva tu documento de identidad (DNI, NIE o pasaporte).",
  ];
  // Deposit bookings: the rest is paid in cash when boarding.
  if (cash > 0) tips.push(`Paga ${formatPrice(cash)} en efectivo al subir al bus (por persona).`);
  const walletRow = wallet.apple || wallet.google;
  const paxH = 30 + rowsN * rowH;
  const tipsH = 26 + tips.length * 14;
  const c3H = 18 + paxH + tipsH + (walletRow ? 46 : 0) + 6;
  page.drawSvgPath(boxPath(CW, c3H), { x: M, y: Y(c3Top), color: WHITE });
  let y = c3Top + 26;
  label(page, fonts, `Pasajero ${ticket.seat} de ${ticket.of}`, left, Y(y));
  const colW = innerW / cols;
  passengers.forEach((p, i) => {
    const c = Math.floor(i / rowsN);
    const r = i % rowsN;
    const x = left + c * colW;
    const py = Y(y + 20 + r * rowH);
    page.drawText(String(ticket.seat + i).padStart(2, "0"), {
      x,
      y: py,
      size: 9,
      font: fonts.bold,
      color: MUTED,
    });
    const nm = fit(
      p.documentId ? `${p.name}  ·  ${p.documentId}` : p.name,
      fonts.bold,
      10.5,
      colW - 30,
    );
    page.drawText(nm.text, { x: x + 20, y: py, size: nm.size, font: fonts.bold, color: INK });
  });
  y += paxH;
  page.drawLine({
    start: { x: left, y: Y(y - 6) },
    end: { x: left + innerW, y: Y(y - 6) },
    thickness: 0.8,
    color: LINE,
  });
  label(page, fonts, "Antes de salir", left, Y(y + 12));
  tips.forEach((t, i) => {
    const ty = Y(y + 29 + i * 14);
    page.drawCircle({ x: left + 3, y: ty + 3.5, size: 2.4, color: YELLOW });
    page.drawText(pdfSafe(t), { x: left + 12, y: ty, size: 9.5, font: fonts.regular, color: INK });
  });
  y += tipsH;
  if (walletRow) {
    const base = `${siteUrl()}/reservar/ticket/wallet`;
    const q = `?id=${bundle.booking.id}&ref=${encodeURIComponent(line.reference)}&p=${ticket.seat}`;
    const both = wallet.apple && wallet.google;
    const bw = both ? (innerW - 10) / 2 : Math.min(innerW, 240);
    let bx = left;
    for (const [on, text, kind] of [
      [wallet.apple, "Añadir a Apple Wallet", "apple"],
      [wallet.google, "Añadir a Google Wallet", "google"],
    ] as const) {
      if (!on) continue;
      button(doc, page, fonts, {
        x: bx,
        y: Y(y + 40),
        w: bw,
        h: 32,
        text,
        bg: BLACK,
        fg: WHITE,
        url: `${base}/${kind}${q}`,
      });
      bx += bw + 10;
    }
  }

  // Footer.
  const host = siteUrl().replace(/^https?:\/\//, "");
  const foot = pdfSafe(
    `¿Dudas? WhatsApp ${site.phoneDisplay} (solo mensajes)  ·  ${host}  ·  Ver el billete online`,
  );
  page.drawText(foot, {
    x: M + 6,
    y: Y(c3Top + c3H + 20),
    size: 8.5,
    font: fonts.regular,
    color: MUTED,
  });
  page.drawText(
    pdfSafe(
      "Cancelación gratuita hasta 14 días antes del viaje. Después, no podemos devolverte el dinero.",
    ),
    { x: M + 6, y: Y(c3Top + c3H + 34), size: 8.5, font: fonts.regular, color: MUTED },
  );
  link(
    doc,
    page,
    ticketUrl,
    M + 6,
    Y(c3Top + c3H + 24),
    fonts.regular.widthOfTextAtSize(foot, 8.5),
    12,
  );
}

/** Which tickets a PDF holds: one passenger (`ref` + `seat`), or all of them. */
export type TicketPick = { reference?: string | null; seat?: number | null };

/** Every passenger ticket of a booking, in order (trip by trip, seat by seat). */
export function bundleTickets(bundle: TicketBundle, pick: TicketPick = {}) {
  return bundle.lines
    .filter((l) => !pick.reference || l.reference === pick.reference)
    .flatMap((line) =>
      passengerTickets(line, bundle.booking.customerName)
        .filter((t) => !pick.seat || t.seat === pick.seat)
        .map((ticket) => ({ line, ticket })),
    );
}

async function renderPdf(
  bundle: TicketBundle,
  tickets: ReturnType<typeof bundleTickets>,
  wallet: PdfWallet,
  covers: CoverCache,
  logoPng: Uint8Array | null,
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const one = tickets.length === 1 ? tickets[0] : null;
  doc.setTitle(
    `Billete Binatna ${bundle.booking.reference}${one && one.ticket.of > 1 ? ` (${one.ticket.seat}/${one.ticket.of})` : ""}`,
  );
  doc.setAuthor(site.name);
  doc.setCreator(site.name);
  const fonts = {
    regular: await doc.embedFont(StandardFonts.Helvetica),
    bold: await doc.embedFont(StandardFonts.HelveticaBold),
  };
  const logo = logoPng ? await doc.embedPng(logoPng) : null;
  for (const { line, ticket } of tickets) {
    await drawTicket(doc, fonts, logo, bundle, line, ticket, wallet, covers);
  }
  return doc.save();
}

/**
 * One PDF with a page per passenger ticket of the booking ("Descargar todos"),
 * or only the picked passenger. Null when the pick matches no ticket.
 */
export async function buildTicketPdf(
  bundle: TicketBundle,
  wallet: PdfWallet = { google: false, apple: false },
  pick: TicketPick = {},
): Promise<Uint8Array | null> {
  const tickets = bundleTickets(bundle, pick);
  if (!tickets.length) return null;
  return renderPdf(bundle, tickets, wallet, new Map(), await logoBytes());
}

/** One PDF per passenger (email attachments), each with its own QR. */
export async function buildPassengerPdfs(
  bundle: TicketBundle,
  wallet: PdfWallet = { google: false, apple: false },
): Promise<{ reference: string; seat: number; of: number; name: string; pdf: Uint8Array }[]> {
  const covers: CoverCache = new Map();
  const logo = await logoBytes();
  const out = [];
  for (const t of bundleTickets(bundle)) {
    out.push({
      reference: t.line.reference,
      seat: t.ticket.seat,
      of: t.ticket.of,
      name: t.ticket.passenger.name,
      pdf: await renderPdf(bundle, [t], wallet, covers, logo),
    });
  }
  return out;
}
