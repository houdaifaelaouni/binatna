import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { pdfSafe } from "@/lib/tickets/pdf";

/*
 * The guide's list for the day of the trip: ONE A4 page, two columns, every
 * passenger in booking order with their phone, boxes to tick on the way out
 * and back, and the cash to collect. Rows shrink so a full coach (54, 70 or
 * more) still fits on the single page.
 */

export type GuideRow = { name: string; phone: string | null; cashCents: number };

export type GuideListInput = {
  tourTitle: string;
  /** Already formatted for Madrid, e.g. "Sábado, 2 de enero de 2027 · 08:00". */
  when: string;
  rows: GuideRow[];
  logoPng: Uint8Array | null;
};

const W = 595.28;
const H = 841.89;
const M = 34;
const GAP = 12;
const COL_W = (W - M * 2 - GAP) / 2;

const hex = (h: string) =>
  rgb(
    parseInt(h.slice(1, 3), 16) / 255,
    parseInt(h.slice(3, 5), 16) / 255,
    parseInt(h.slice(5, 7), 16) / 255,
  );
const LILAC = hex("#5B1FE8");
const INK = hex("#0F172A");
const MUTED = hex("#64748B");
const LINE = hex("#CBD5E1");
const ZEBRA = hex("#F8FAFC");
const GREY = hex("#E2E8F0");
const CASH_BG = hex("#D1FAE5");
const CASH_INK = hex("#047857");
const WHITE = rgb(1, 1, 1);

// Column widths inside one half of the page (sum = COL_W).
const NUM = 18;
const IDA = 24;
const VUELTA = 37;
const PAGO = 38;
const COBR = 28;
const NAME = COL_W - NUM - IDA - VUELTA - PAGO - COBR;

const euros = (cents: number) =>
  `${(cents / 100).toLocaleString("es-ES", { maximumFractionDigits: 2 })} €`;

function fit(text: string, font: PDFFont, size: number, max: number): string {
  let t = pdfSafe(text);
  if (font.widthOfTextAtSize(t, size) <= max) return t;
  while (t.length > 1 && font.widthOfTextAtSize(`${t}...`, size) > max) t = t.slice(0, -1);
  return `${t}...`;
}

/** A small tick drawn with lines (the standard fonts have no ✓). */
function tick(page: PDFPage, x: number, y: number, s: number, color = WHITE) {
  page.drawLine({
    start: { x, y: y + s * 0.45 },
    end: { x: x + s * 0.35, y },
    thickness: 0.9,
    color,
  });
  page.drawLine({
    start: { x: x + s * 0.35, y },
    end: { x: x + s, y: y + s },
    thickness: 0.9,
    color,
  });
}

export async function guideListPdf(input: GuideListInput): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(pdfSafe(`Lista de participantes - ${input.tourTitle}`));
  doc.setAuthor("Binatna");
  const page = doc.addPage([W, H]);
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const total = input.rows.length;
  const cashPeople = input.rows.filter((r) => r.cashCents > 0);
  const cashTotal = cashPeople.reduce((s, r) => s + r.cashCents, 0);

  // Header: logo left, title + trip on the right.
  let top = H - M;
  if (input.logoPng) {
    const logo = await doc.embedPng(input.logoPng);
    const lw = 170;
    const lh = (logo.height / logo.width) * lw;
    page.drawImage(logo, { x: M, y: top - lh, width: lw, height: lh });
  }
  const right = W - M;
  const title = "LISTA DE PARTICIPANTES";
  page.drawText(title, {
    x: right - bold.widthOfTextAtSize(title, 17),
    y: top - 16,
    size: 17,
    font: bold,
    color: LILAC,
  });
  const maxInfo = W - M * 2 - 190;
  const destino = fit(`Destino: ${input.tourTitle}`, regular, 9, maxInfo);
  page.drawText(destino, {
    x: right - regular.widthOfTextAtSize(destino, 9),
    y: top - 31,
    size: 9,
    font: regular,
    color: INK,
  });
  const fecha = fit(`Fecha: ${input.when}`, regular, 9, maxInfo);
  page.drawText(fecha, {
    x: right - regular.widthOfTextAtSize(fecha, 9),
    y: top - 43,
    size: 9,
    font: regular,
    color: INK,
  });
  top -= 56;

  // Summary bar.
  const barH = 20;
  page.drawRectangle({
    x: M,
    y: top - barH,
    width: W - M * 2,
    height: barH,
    borderColor: LILAC,
    borderWidth: 0.8,
  });
  const parts = [
    `Total: ${total} ${total === 1 ? "persona" : "personas"}`,
    cashPeople.length
      ? `Efectivo a cobrar: ${euros(cashTotal)} (${cashPeople.length} ${cashPeople.length === 1 ? "persona" : "personas"})`
      : "Efectivo a cobrar: 0 €",
    `Ida: ___ / ${total}`,
    `Vuelta: ___ / ${total}`,
  ];
  const size = 8.5;
  const widths = parts.map((p) => bold.widthOfTextAtSize(pdfSafe(p), size));
  const spare = (W - M * 2 - 20 - widths.reduce((a, b) => a + b, 0)) / (parts.length - 1);
  let px = M + 10;
  parts.forEach((p, i) => {
    page.drawText(pdfSafe(p), { x: px, y: top - barH / 2 - 3, size, font: bold, color: INK });
    px += widths[i] + spare;
  });
  top -= barH + 10;

  // Table: two halves, rows sized so everyone fits above the footer.
  const footer = M + 22;
  const headH = 16;
  const perCol = Math.max(Math.ceil(total / 2), 1);
  const rowH = Math.min(24, (top - headH - footer) / perCol);
  const nameSize = Math.min(9, rowH * 0.42);
  const phoneSize = Math.min(7, rowH * 0.32);
  const twoLines = rowH >= nameSize + phoneSize + 3;

  const cols = [
    { label: "Nº", w: NUM },
    { label: "Nombre y teléfono", w: NAME },
    { label: "IDA", w: IDA, tick: true },
    { label: "VUELTA", w: VUELTA, tick: true },
    { label: "Pago", w: PAGO },
    { label: "Cobr.", w: COBR, tick: true },
  ];

  for (let half = 0; half < 2; half++) {
    const slice = input.rows.slice(half * perCol, (half + 1) * perCol);
    if (half === 1 && slice.length === 0) break;
    const x0 = M + half * (COL_W + GAP);
    // Header row.
    page.drawRectangle({ x: x0, y: top - headH, width: COL_W, height: headH, color: LILAC });
    let cx = x0;
    for (const c of cols) {
      const ls = 6.4;
      const txtW = bold.widthOfTextAtSize(pdfSafe(c.label), ls);
      const lw = txtW + (c.tick ? 6 : 0);
      const tx = c.label === "Nombre y teléfono" ? cx + 3 : cx + (c.w - lw) / 2;
      page.drawText(pdfSafe(c.label), {
        x: tx,
        y: top - headH + 5.4,
        size: ls,
        font: bold,
        color: WHITE,
      });
      if (c.tick) tick(page, tx + txtW + 2, top - headH + 5.6, 4);
      cx += c.w;
    }
    // Body rows.
    slice.forEach((r, i) => {
      const n = half * perCol + i + 1;
      const y = top - headH - (i + 1) * rowH;
      if (i % 2 === 1) page.drawRectangle({ x: x0, y, width: COL_W, height: rowH, color: ZEBRA });
      const cashX = x0 + NUM + NAME + IDA + VUELTA;
      if (r.cashCents > 0) {
        page.drawRectangle({ x: cashX, y, width: PAGO + COBR, height: rowH, color: CASH_BG });
      } else {
        page.drawRectangle({ x: cashX + PAGO, y, width: COBR, height: rowH, color: GREY });
      }
      page.drawLine({
        start: { x: x0, y },
        end: { x: x0 + COL_W, y },
        thickness: 0.4,
        color: LINE,
      });
      const num = String(n);
      page.drawText(num, {
        x: x0 + NUM - 3 - regular.widthOfTextAtSize(num, nameSize * 0.9),
        y: y + rowH / 2 - nameSize * 0.32,
        size: nameSize * 0.9,
        font: regular,
        color: MUTED,
      });
      const nx = x0 + NUM + 3;
      const nameW = NAME - 6;
      if (twoLines && r.phone) {
        const block = nameSize + phoneSize + 1;
        const base = y + (rowH - block) / 2;
        page.drawText(fit(r.name, bold, nameSize, nameW), {
          x: nx,
          y: base + phoneSize + 1.5,
          size: nameSize,
          font: bold,
          color: INK,
        });
        page.drawText(fit(r.phone, regular, phoneSize, nameW), {
          x: nx,
          y: base,
          size: phoneSize,
          font: regular,
          color: MUTED,
        });
      } else {
        const phone = r.phone ? pdfSafe(r.phone) : "";
        const pw = phone ? regular.widthOfTextAtSize(phone, phoneSize) + 4 : 0;
        page.drawText(fit(r.name, bold, nameSize, nameW - pw), {
          x: nx,
          y: y + rowH / 2 - nameSize * 0.32,
          size: nameSize,
          font: bold,
          color: INK,
        });
        if (phone)
          page.drawText(phone, {
            x: nx + nameW - pw + 4,
            y: y + rowH / 2 - phoneSize * 0.32,
            size: phoneSize,
            font: regular,
            color: MUTED,
          });
      }
      if (r.cashCents > 0) {
        const t = `Ef. ${euros(r.cashCents)}`;
        const ts = Math.min(7.5, nameSize);
        page.drawText(fit(t, bold, ts, PAGO - 4), {
          x: cashX + 3,
          y: y + rowH / 2 - ts * 0.32,
          size: ts,
          font: bold,
          color: CASH_INK,
        });
      }
    });
    slice.forEach((_, i) => {
      const y = top - headH - (i + 1) * rowH;
      page.drawLine({
        start: { x: x0, y },
        end: { x: x0 + COL_W, y },
        thickness: 0.4,
        color: LINE,
      });
    });
    // Column lines: thin grey, lilac after the name and after VUELTA (like the guide's sheet).
    const bottom = top - headH - slice.length * rowH;
    let lx = x0;
    cols.forEach((c, idx) => {
      lx += c.w;
      if (idx === cols.length - 1) return;
      const strong = idx === 1 || idx === 3;
      page.drawLine({
        start: { x: lx, y: top - headH },
        end: { x: lx, y: bottom },
        thickness: strong ? 0.9 : 0.4,
        color: strong ? LILAC : LINE,
      });
    });
    page.drawRectangle({
      x: x0,
      y: bottom,
      width: COL_W,
      height: top - bottom,
      borderColor: LINE,
      borderWidth: 0.5,
    });
  }

  // Footer.
  const f1 = "Binatna · Lista de participantes · Ida / Vuelta";
  page.drawText(pdfSafe(f1), {
    x: (W - regular.widthOfTextAtSize(pdfSafe(f1), 7.5)) / 2,
    y: M + 8,
    size: 7.5,
    font: regular,
    color: MUTED,
  });
  const f2 = "Este viaje lo organiza Binatna, marca comercial de Tripcelona S.L.";
  page.drawText(pdfSafe(f2), {
    x: (W - regular.widthOfTextAtSize(pdfSafe(f2), 5.5)) / 2,
    y: M,
    size: 5.5,
    font: regular,
    color: MUTED,
  });

  return doc.save();
}
