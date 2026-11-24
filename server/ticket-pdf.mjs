// The PDF boarding pass attached to the ticket email.
// Hand-written PDF (Helvetica base fonts + the QR drawn as vector squares) so the function bundle
// needs no new dependency and the file stays around 20 KB: easy on Resend's attachment limit.
import QRCode from "qrcode";

const PAGE_W = 595.28; // A4 portrait
const PAGE_H = 841.89;

const PINE = [0.1176, 0.2902, 0.2431]; // #1e4a3e
const GOLD = [0.9059, 0.6392, 0.2275]; // #e7a33a
const GOLD_DARK = [0.5412, 0.4157, 0.1647];
const INK = [0.1059, 0.1294, 0.1098]; // #1b211c
const SOFT = [0.2941, 0.3216, 0.298];
const PAPER = [0.9529, 0.9412, 0.9059]; // #f3f0e7
const CARD = [1, 1, 1];
const LINE = [0.8941, 0.8745, 0.8235];

const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

// Helvetica-Bold advance widths (1/1000 em) for printable ASCII: only used for wrapping,
// so a slightly generous value is safer than an exact one.
const WIDTHS = [
  278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278,
  556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611,
  975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778,
  667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556,
  333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611,
  611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584,
];
const BASE = { "á": "a", "é": "e", "í": "i", "ó": "o", "ú": "u", "ü": "u", "ñ": "n", "ç": "c", "Á": "A", "É": "E", "Í": "I", "Ó": "O", "Ú": "U", "Ü": "U", "Ñ": "N", "Ç": "C", "¿": "?", "¡": "!", "€": "$" };

const fmt = (n) => String(Math.round(n * 1000) / 1000);

/** WinAnsi-safe text: emoji and other glyphs Helvetica cannot draw are dropped, quotes/es-dashes folded. */
export function pdfText(value, max = 200) {
  return String(value ?? "")
    .normalize("NFC")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/\u00a0/g, " ")
    .replace(/\u20ac/g, "\u0080") // euro sign: WinAnsi 0x80
    .replace(/[^\u0020-\u00ff]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

/** Literal PDF string with octal escapes, so accents survive whatever encoding the reader assumes. */
function literal(text) {
  let out = "";
  for (const ch of text) {
    const code = ch.codePointAt(0);
    if (ch === "(" || ch === ")" || ch === "\\") out += `\\${ch}`;
    else if (code < 32 || code > 126) out += `\\${code.toString(8).padStart(3, "0")}`;
    else out += ch;
  }
  return out;
}

export function textWidth(text, size, tc = 0) {
  let units = 0;
  for (const ch of text) {
    const base = BASE[ch] ?? ch;
    const code = base.codePointAt(0);
    units += code >= 32 && code <= 126 ? WIDTHS[code - 32] : 600;
  }
  return (units / 1000) * size + tc * Math.max(0, [...text].length - 1);
}

function wrap(text, size, maxWidth, maxLines = 3) {
  const words = text.split(" ").filter(Boolean);
  const lines = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (line && textWidth(next, size) > maxWidth) {
      lines.push(line);
      line = word;
      if (lines.length === maxLines - 1) break;
    } else line = next;
  }
  if (line) lines.push(line);
  const rest = words.slice(lines.join(" ").split(" ").filter(Boolean).length).join(" ");
  if (rest && lines.length) lines[lines.length - 1] = `${lines[lines.length - 1]} ${rest}`;
  return lines.slice(0, maxLines);
}

/** Shrinks the font until the text fits, so a long name never runs off the card. */
function fit(text, size, maxWidth, min = 8) {
  let s = size;
  while (s > min && textWidth(text, s) > maxWidth) s -= 0.5;
  return { text, size: s };
}

class Page {
  constructor() {
    this.ops = [];
    this.pages = [];
  }
  add() {
    this.ops = [];
    this.pages.push(this.ops);
    return this;
  }
  op(s) {
    this.ops.push(s);
  }
  fill(rgb) {
    this.op(`${fmt(rgb[0])} ${fmt(rgb[1])} ${fmt(rgb[2])} rg`);
  }
  stroke(rgb, width = 0.8) {
    this.op(`${fmt(rgb[0])} ${fmt(rgb[1])} ${fmt(rgb[2])} RG`);
    this.op(`${fmt(width)} w`);
  }
  rect(x, y, w, h, { fill, stroke, width } = {}) {
    if (fill) this.fill(fill);
    if (stroke) this.stroke(stroke, width);
    this.op(`${fmt(x)} ${fmt(y)} ${fmt(w)} ${fmt(h)} re ${fill && stroke ? "B" : fill ? "f" : "S"}`);
  }
  line(x1, y1, x2, y2, { color = LINE, width = 0.8 } = {}) {
    this.stroke(color, width);
    this.op(`${fmt(x1)} ${fmt(y1)} m ${fmt(x2)} ${fmt(y2)} l S`);
  }
  text(str, { x, y, size = 10, bold = false, color = INK, tc = 0, align = "left" } = {}) {
    if (!str) return;
    const width = textWidth(str, size, tc);
    const left = align === "right" ? x - width : align === "center" ? x - width / 2 : x;
    this.fill(color);
    this.op(`BT /${bold ? "F2" : "F1"} ${fmt(size)} Tf ${fmt(left)} ${fmt(y)} Td${tc ? ` ${fmt(tc)} Tc` : ""} (${literal(str)}) Tj ET`);
  }
}

/** Assembles the pages into a valid PDF 1.4 file. */
function build(pages) {
  const objects = [];
  const add = (body) => objects.push(body) - 1;
  const catalog = add("");
  const tree = add("");
  const helvetica = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
  const bold = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
  const kids = [];
  for (const ops of pages) {
    const stream = ops.join("\n");
    const content = add(`<< /Length ${Buffer.byteLength(stream, "latin1")} >>\nstream\n${stream}\nendstream`);
    const page = add(
      `<< /Type /Page /Parent ${tree + 1} 0 R /MediaBox [0 0 ${fmt(PAGE_W)} ${fmt(PAGE_H)}] `
      + `/Resources << /Font << /F1 ${helvetica + 1} 0 R /F2 ${bold + 1} 0 R >> >> /Contents ${content + 1} 0 R >>`,
    );
    kids.push(`${page + 1} 0 R`);
  }
  objects[catalog] = `<< /Type /Catalog /Pages ${tree + 1} 0 R >>`;
  objects[tree] = `<< /Type /Pages /Kids [${kids.join(" ")}] /Count ${pages.length} >>`;

  let out = "%PDF-1.4\n";
  const offsets = [];
  objects.forEach((body, i) => {
    offsets.push(Buffer.byteLength(out, "latin1"));
    out += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const startxref = Buffer.byteLength(out, "latin1");
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) out += `${String(offset).padStart(10, "0")} 00000 n \n`;
  out += `trailer\n<< /Size ${objects.length + 1} /Root ${catalog + 1} 0 R >>\nstartxref\n${startxref}\n%%EOF\n`;
  return Buffer.from(out, "latin1");
}

function formatDate(iso) {
  const [y, m, d] = String(iso || "").split("-").map(Number);
  return y && m && d ? `${d} de ${MONTHS[m - 1]} de ${y}` : "";
}

/** "07:00" -> "06:45": gates close 15 minutes before departure, as the email says. */
function boardedAt(time) {
  const [h, m] = String(time || "").split(":").map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return "";
  const total = ((h * 60 + m - 15) % 1440 + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

function drawQr(pdf, code, { x, y, box }) {
  const qr = QRCode.create(code, { errorCorrectionLevel: "M" });
  const n = qr.modules.size;
  const quiet = 2;
  const module = box / (n + quiet * 2);
  const dark = (row, col) => Boolean(qr.modules.get ? qr.modules.get(row, col) : qr.modules.data[row * n + col]);
  for (let row = 0; row < n; row++) {
    let col = 0;
    while (col < n) {
      if (!dark(row, col)) {
        col++;
        continue;
      }
      let end = col;
      while (end + 1 < n && dark(row, end + 1)) end++;
      pdf.rect(
        x + (quiet + col) * module,
        y + box - (quiet + row) * module - module,
        (end - col + 1) * module + 0.08,
        module + 0.08,
        { fill: INK },
      );
      col = end + 1;
    }
  }
}

/**
 * One page per passenger, Binatna-branded. Deliberately no passenger/orders list: the attachment
 * carries this traveller's own pass (the email body already lists who is coming).
 */
export function ticketPdf({ request, trip, passes, origin = "" }) {
  const pages = new Page();
  const site = String(origin || "").replace(/^https?:\/\//, "").replace(/\/+$/, "") || "binatnaa.com";
  const title = pdfText(trip?.title ?? request?.trip_id ?? "", 120);
  const date = formatDate(trip?.date);
  const depart = pdfText(trip?.departTime ?? "", 12);
  const boarding = boardedAt(depart);
  const meeting = pdfText(trip?.meetingPoint ?? "", 160);
  const reference = pdfText(request?.id ?? "", 20);
  const places = Number(request?.places) || passes.length;
  const M = 40;
  const CW = PAGE_W - M * 2;
  const Y = (top) => PAGE_H - top;

  for (const pass of passes) {
    pages.add();
    const pdf = pages;

    // Header band
    pdf.rect(0, Y(118), PAGE_W, 118, { fill: PINE });
    pdf.text("BINATNA", { x: M, y: Y(60), size: 24, bold: true, color: PAPER, tc: 3 });
    pdf.text("TARJETA DE EMBARQUE - BOARDING PASS", { x: M, y: Y(78), size: 8, bold: true, color: GOLD, tc: 1.8 });
    pdf.text("E-TICKET", { x: PAGE_W - M, y: Y(58), size: 11, bold: true, color: PAPER, align: "right", tc: 1.4 });
    pdf.text(reference, { x: PAGE_W - M, y: Y(78), size: 9, bold: true, color: GOLD, align: "right", tc: 1 });

    // Trip
    let top = 118 + 40;
    const titleSize = 16;
    const lines = wrap(title, titleSize, CW);
    lines.forEach((line, i) => pdf.text(line, { x: M, y: Y(top + i * 20), size: titleSize, bold: true, color: INK }));
    top += lines.length * 20 + 6;

    const when = [date, depart && `Salida ${depart}`].filter(Boolean).join(" · ");
    if (when) pdf.text(when, { x: M, y: Y(top), size: 10.5, color: SOFT });
    top += 18;
    pdf.line(M, Y(top), PAGE_W - M, Y(top), { color: LINE, width: 1 });
    top += 26;

    const label = (text, x, at) => pdf.text(text, { x, y: Y(at), size: 7, bold: true, color: GOLD_DARK, tc: 1.2 });
    const value = (text, x, at, size, width) => {
      const v = fit(pdfText(text, 80), size, width);
      pdf.text(v.text, { x, y: Y(at + 16), size: v.size, bold: true, color: INK });
    };

    // Passenger and reference
    label("PASAJERO", M, top);
    value(pass.passenger || request?.name, M, top, 15, CW);
    top += 40;

    label("REFERENCIA", M, top);
    value(reference, M, top, 12, 150);
    label("PLAZA", M + 190, top);
    value(`${pass.seat} de ${places}`, M + 190, top, 12, 120);
    label("SALIDA", PAGE_W - M, top);
    pdf.text(depart || "—", { x: PAGE_W - M, y: Y(top + 16), size: 12, bold: true, color: INK, align: "right" });
    top += 36;

    label("EMBARQUE", M, top);
    value(boarding || "—", M, top, 12, 150);
    label("FECHA", M + 190, top);
    value(date || "—", M + 190, top, 11, 290);
    top += 34;

    // QR card
    const cardTop = top + 6;
    const cardH = 250;
    pdf.rect(M, Y(cardTop + cardH), CW, cardH, { fill: CARD, stroke: LINE, width: 1 });
    pdf.text("TU CÓDIGO DE EMBARQUE", { x: PAGE_W / 2, y: Y(cardTop + 26), size: 8, bold: true, color: GOLD_DARK, align: "center", tc: 1.6 });
    const box = 150;
    drawQr(pdf, String(pass.code), { x: (PAGE_W - box) / 2, y: Y(cardTop + 44 + box), box });
    pdf.text(pdfText(pass.code, 20), { x: PAGE_W / 2, y: Y(cardTop + 44 + box + 30), size: 15, bold: true, color: INK, align: "center", tc: 2.4 });
    pdf.text("Muéstralo al conductor al subir", { x: PAGE_W / 2, y: Y(cardTop + 44 + box + 50), size: 9, color: SOFT, align: "center" });
    top = cardTop + cardH + 34;

    // Meeting point + reminders
    if (meeting) {
      label("PUNTO DE ENCUENTRO", M, top);
      const mw = CW;
      const mlines = wrap(meeting, 10.5, mw);
      mlines.forEach((line, i) => pdf.text(line, { x: M, y: Y(top + 16 + i * 14), size: 10.5, color: SOFT }));
      top += 16 + mlines.length * 14 + 14;
    }

    label("ANTES DE SALIR", M, top);
    const tips = [
      "Llega 15 minutos antes de la salida.",
      "Enseña este código QR (o el PDF) al subir.",
      "Lleva tu documento de identidad.",
    ];
    tips.forEach((tip, i) => pdf.text(`- ${tip}`, { x: M, y: Y(top + 16 + i * 14), size: 9.5, color: SOFT }));

    // Footer
    pdf.rect(0, 0, PAGE_W, 64, { fill: PAPER });
    pdf.text("¿Dudas? WhatsApp +34 664 21 92 69", { x: M, y: 38, size: 9, bold: true, color: PINE });
    pdf.text(site, { x: PAGE_W - M, y: 38, size: 9, color: SOFT, align: "right" });
    pdf.text("Binatna · Excursiones desde Barcelona", { x: M, y: 22, size: 8, color: SOFT });
    if (passes.length > 1) {
      pdf.text(`${pass.seat} / ${passes.length}`, { x: PAGE_W - M, y: 22, size: 8, color: SOFT, align: "right" });
    }
  }

  return build(pages.pages);
}
