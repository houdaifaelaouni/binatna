import { describe, expect, it } from "vitest";
import { LLMS_DEPARTURE_LINE, llmsTourLine } from "@/lib/seo/llms";
import type { TourSummary } from "@/lib/tours/types";

const tour = (over: Partial<TourSummary> = {}): TourSummary => ({
  slug: "pas-de-la-casa-nieve-y-compras",
  title: "Pas de la Casa",
  area: "Andorra",
  areaSlug: null,
  difficulty: null,
  durationMinutes: null,
  priceFromCents: 3600,
  summary: "Nieve y compras.",
  image: null,
  departures: [],
  ...over,
});

describe("llms.txt lines", () => {
  it("names both departure stops", () => {
    expect(LLMS_DEPARTURE_LINE).toContain("Plaça de Catalunya");
    expect(LLMS_DEPARTURE_LINE).toContain("Mataró");
  });

  it("gives the next open date and the online + cash split", () => {
    const line = llmsTourLine(
      tour({
        departures: [
          {
            id: "a",
            startsAt: "2026-12-26T09:00:00Z",
            endsAt: null,
            seatsLeft: 0,
            priceCents: 3600,
            status: "sold_out",
          },
          {
            id: "b",
            startsAt: "2027-01-02T07:00:00Z",
            endsAt: null,
            seatsLeft: 10,
            priceCents: 3600,
            depositCents: 2600,
            status: "open",
          },
        ],
      }),
      "https://www.binatnaa.com",
    );
    expect(line).toContain("(https://www.binatnaa.com/excursiones/pas-de-la-casa-nieve-y-compras)");
    expect(line).toContain("36 € / persona.");
    expect(line).toContain("Próxima salida: sábado, 2 de enero de 2027.");
    expect(line).toContain("26 € online al reservar y 10 € en efectivo");
    expect(line).not.toMatch(/plazas|agotad/i);
  });

  it("says dates are coming when nothing is open, without repeating it", () => {
    const line = llmsTourLine(
      tour({ summary: "Carcassonne. Próximas fechas muy pronto." }),
      "https://x",
    );
    expect(line.match(/Próximas fechas muy pronto/g)).toHaveLength(1);
    expect(line).not.toContain("Próxima salida");
  });
  it("names a date's own boarding points only when they differ from the trip's", () => {
    const usual = [
      "Barcelona · 08:00 · Parada al lado de Plaça de Catalunya · https://maps.app.goo.gl/a",
    ];
    const dep = (pickupPoints?: string[]) => ({
      id: "c",
      startsAt: "2027-01-03T07:00:00Z",
      endsAt: null,
      seatsLeft: 10,
      priceCents: 3600,
      status: "open" as const,
      ...(pickupPoints ? { pickupPoints } : {}),
    });
    const moved = llmsTourLine(
      tour({
        pickupPoints: usual,
        departures: [
          dep(["Barcelona · 08:00 · Estación del Norte, andén 1 · https://www.google.com/maps/x"]),
        ],
      }),
      "https://x",
    );
    expect(moved).toContain(
      "Salida de esta fecha: Barcelona · 08:00 · Estación del Norte, andén 1.",
    );
    expect(moved).not.toContain("google.com");
    const same = llmsTourLine(tour({ pickupPoints: usual, departures: [dep(usual)] }), "https://x");
    expect(same).not.toContain("Salida de esta fecha");
    expect(
      llmsTourLine(tour({ pickupPoints: usual, departures: [dep()] }), "https://x"),
    ).not.toContain("Salida de esta fecha");
  });
});
