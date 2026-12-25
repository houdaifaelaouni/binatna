import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import type { TicketBundle } from "@/lib/booking/passengers";
import type { BookingDetails } from "@/lib/booking/details";
import { confirmationEmail, ticketEmail } from "@/lib/email/templates";
import { passengerTickets, shareCents } from "@/lib/tickets/display";
import { buildPassengerPdfs, buildTicketPdf, pdfSafe } from "@/lib/tickets/pdf";

const booking: BookingDetails = {
  id: "00000000-0000-4000-8000-000000000001",
  reference: "BN-2026-0042",
  status: "paid",
  customerName: "Núria Puig",
  email: "nuria@example.com",
  phone: null,
  travellers: 2,
  totalCents: 9800,
  onlineCents: 9800,
  pickupNote: null,
  pickupPoint: null,
  cart: null,
  departure: { id: "d1", startsAt: "2026-12-20T07:00:00Z", endsAt: null, status: "open" },
  tour: {
    slug: "garrotxa",
    title: "Fageda d’en Jordà y Castellfollit — día completo",
    meetingPoint: "Estació del Nord, C/ d'Alí Bei 80, Barcelona",
    mapUrl: null,
    pickupPoints: [],
    packingList: [],
    durationMinutes: null,
  },
};

export const bundle = (passengers: number): TicketBundle => ({
  booking,
  completedAt: "2026-11-21T10:00:00Z",
  lines: [
    {
      bookingId: booking.id,
      reference: booking.reference,
      slug: booking.tour.slug,
      title: booking.tour.title,
      startsAt: booking.departure.startsAt,
      endsAt: null,
      travellers: passengers,
      meetingPoint: booking.tour.meetingPoint,
      mapUrl: "https://maps.app.goo.gl/V7QCXqumeqdD4YBFA",
      coverUrl: null,
      passengers: Array.from({ length: passengers }, (_, i) => ({
        name: i ? `Pasajero Ñandú ${i}` : "Núria Puig",
        documentId: i % 2 ? null : "12345678Z",
      })),
      totalCents: 4000 * passengers,
      onlineCents: 3000 * passengers,
    },
  ],
});

describe("e-ticket PDF", () => {
  it("keeps Spanish/Catalan letters and drops what Helvetica cannot draw", () => {
    expect(pdfSafe("Núria · l·l — d’en ñ 🎉")).toBe("Núria · l·l - d'en ñ ");
  });

  it("draws one page per passenger (Descargar todos), also with 20", async () => {
    for (const n of [1, 3, 20]) {
      const bytes = await buildTicketPdf(bundle(n));
      const pdf = await PDFDocument.load(bytes!);
      expect(pdf.getPageCount()).toBe(n);
      expect(pdf.getTitle()).toContain(booking.reference);
    }
  });

  it("downloads a single passenger's ticket with ?p=N", async () => {
    const bytes = await buildTicketPdf(bundle(3), undefined, { seat: 2 });
    const pdf = await PDFDocument.load(bytes!);
    expect(pdf.getPageCount()).toBe(1);
    expect(pdf.getTitle()).toContain("(2/3)");
    expect(await buildTicketPdf(bundle(3), undefined, { seat: 4 })).toBeNull();
  });

  it("makes one PDF per passenger for the email", async () => {
    const pdfs = await buildPassengerPdfs(bundle(3));
    expect(pdfs.map((p) => [p.seat, p.of, p.name])).toEqual([
      [1, 3, "Núria Puig"],
      [2, 3, "Pasajero Ñandú 1"],
      [3, 3, "Pasajero Ñandú 2"],
    ]);
    for (const p of pdfs) expect((await PDFDocument.load(p.pdf)).getPageCount()).toBe(1);
  });
});

describe("one ticket per passenger", () => {
  it("splits the price per person, leftover cents on the first seats", () => {
    expect([0, 1, 2].map((i) => shareCents(10000, 3, i))).toEqual([3334, 3333, 3333]);
    expect(shareCents(4000, 1, 0)).toBe(4000);
  });

  it("gives each passenger seat X of N, their name and their share", () => {
    const t = passengerTickets(bundle(3).lines[0], booking.customerName);
    expect(t.map((x) => `${x.seat}/${x.of} ${x.passenger.name}`)).toEqual([
      "1/3 Núria Puig",
      "2/3 Pasajero Ñandú 1",
      "3/3 Pasajero Ñandú 2",
    ]);
    expect(t[0]).toMatchObject({ priceCents: 4000, onlineCents: 3000, cashCents: 1000 });
    expect(t[0].passenger.documentId).toBe("12345678Z");
  });

  it("names unnamed seats like the ticket does (buyer, then Pasajero n)", () => {
    const line = { ...bundle(3).lines[0], passengers: [] };
    expect(passengerTickets(line, "Ana").map((x) => x.passenger.name)).toEqual([
      "Ana",
      "Pasajero 2",
      "Pasajero 3",
    ]);
  });
});

describe("ticket emails", () => {
  it("lists every passenger and links the PDF", () => {
    const b = bundle(2);
    const email = ticketEmail(booking, b.lines, { ticket: "https://x/t", pdf: "https://x/p" });
    expect(email.subject).toContain(booking.reference);
    expect(email.html).toContain("Núria Puig");
    expect(email.html).toContain("Pasajero Ñandú 1");
    expect(email.text).toContain("https://x/p");
  });

  it("links each passenger's own PDF next to their name", () => {
    const lines = bundle(3).lines.map((l) => ({
      ...l,
      pdfHref: (seat: number) => `https://x/p?ref=${l.reference}&p=${seat}`,
    }));
    const email = ticketEmail(booking, lines, { ticket: "https://x/t", pdf: "https://x/p" });
    for (const n of [1, 2, 3]) {
      expect(email.html).toContain(`Ticket ${n} (PDF)`);
      expect(email.html).toContain(`p=${n}`);
      expect(email.text).toContain(`Ticket ${n} de 3`);
    }
    expect(email.html).toContain("Descargar todos los billetes (PDF)");
  });

  it("confirmation asks for passengers when a link is given", () => {
    const urls = { booking: "https://x/b", calendar: "https://x/c" };
    expect(confirmationEmail(booking, urls).html).not.toContain("adjunto");
    expect(confirmationEmail(booking, { ...urls, ticketPdf: "https://x/p" }).html).toContain(
      "van adjuntos en PDF, uno por pasajero",
    );
  });
});

describe("IVA incluida", () => {
  it("shows once in the confirmation email, on the total", () => {
    const urls = { booking: "https://x/b", calendar: "https://x/c" };
    const email = confirmationEmail({ ...booking, onlineCents: 6000, totalCents: 8000 }, urls);
    expect(email.html.match(/IVA incluida/g)).toHaveLength(1);
    expect(email.text.match(/IVA incluida/g)).toHaveLength(1);
  });
});
