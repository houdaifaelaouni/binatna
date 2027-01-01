import { describe, expect, it } from "vitest";
import { tripFacts } from "@/lib/tours/facts";
import type { TourDetail } from "@/lib/tours/types";

const base: TourDetail = {
  id: "t1",
  slug: "andorra",
  title: "Andorra",
  area: "Andorra",
  areaSlug: "andorra",
  difficulty: null,
  durationMinutes: null,
  priceFromCents: 3600,
  summary: null,
  description: null,
  highlights: [],
  inclusions: [],
  exclusions: [],
  packingList: [],
  pickupPoints: [
    "Barcelona · 08:00 · Parada al lado de Plaça de Catalunya · https://maps.app.goo.gl/a",
    "Mataró · 08:30 · Estación de Servicio Repsol · https://maps.app.goo.gl/b",
  ],
  meetingPoint: null,
  mapUrl: null,
  seoTitle: null,
  seoDescription: null,
  priceNote: null,
  image: null,
  images: [],
  itinerary: [],
  faqs: [],
  departures: [
    {
      id: "d1",
      startsAt: "2027-01-16T07:00:00.000Z",
      endsAt: "2027-01-16T21:30:00.000Z",
      seatsLeft: 10,
      priceCents: 3600,
      depositCents: 2600,
      status: "open",
    },
  ],
};

const value = (rows: ReturnType<typeof tripFacts>, label: string) =>
  rows.find((r) => r.label === label)?.value.replace(/\u00a0/g, " ");

describe("tripFacts", () => {
  it("lists price with the online/cash split, date, both stops, length and cancellation", () => {
    const rows = tripFacts(base, "es");
    expect(value(rows, "Precio")).toBe(
      "36 € por persona (26 € online + 10 € en efectivo al subir al autocar)",
    );
    expect(value(rows, "Fecha")).toMatch(/16 de enero/);
    expect(value(rows, "Salida")).toBe(
      "Barcelona · 08:00 · Parada al lado de Plaça de Catalunya / Mataró · 08:30 · Estación de Servicio Repsol",
    );
    expect(value(rows, "Duración del día")).toBe("unas 14 h 30 min");
    expect(value(rows, "Cancelación")).toContain("14 días");
  });

  it("uses the date's own boarding points and 'hora por confirmar' when the time is not fixed", () => {
    const tour: TourDetail = {
      ...base,
      departures: [
        {
          ...base.departures[0]!,
          startsAt: "2027-01-16T08:15:01.000Z",
          pickupPoints: [
            "Mataró · Estación de Servicio Repsol",
            "Barcelona · Estación del Norte, andén 1",
          ],
        },
      ],
    };
    expect(value(tripFacts(tour, "es"), "Salida")).toBe(
      "Mataró · hora por confirmar · Estación de Servicio Repsol / Barcelona · hora por confirmar · Estación del Norte, andén 1",
    );
    expect(value(tripFacts(tour, "es"), "Duración del día")).toBeUndefined();
  });

  it("marks a sold-out date and says new dates are coming when there is none", () => {
    const full = { ...base, departures: [{ ...base.departures[0]!, status: "sold_out" as const }] };
    expect(value(tripFacts(full, "es"), "Fecha")).toMatch(/· Completo$/);
    const none = { ...base, departures: [] };
    expect(value(tripFacts(none, "es"), "Fecha")).toBe("Nuevas fechas próximamente");
    expect(value(tripFacts(none, "es"), "Precio")).toBe("36 € por persona");
  });

  it("translates labels", () => {
    const rows = tripFacts(base, "en");
    expect(rows.map((r) => r.label)).toEqual([
      "Price",
      "Date",
      "Departure",
      "Length of the day",
      "Cancellation",
    ]);
  });
});
