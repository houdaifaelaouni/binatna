import { describe, expect, it } from "vitest";
import {
  pickupLabel,
  pickupMapUrl,
  pickupMinutes,
  pickupPlace,
  pickupSiteLabel,
  pickupStartsAt,
  departureCities,
} from "@/lib/booking/pickup";
import { ownerAlertEmail, ticketEmail } from "@/lib/email/templates";

describe("pickup points", () => {
  it("reads the time of a line", () => {
    expect(pickupMinutes("Mataró · 08:30 · Estación de Renfe")).toBe(510);
    expect(pickupMinutes("Barcelona")).toBeNull();
  });

  it("moves the departure to the chosen point's time (Madrid, winter)", () => {
    // 07:00Z = 08:00 in Barcelona on 2 Jan.
    expect(pickupStartsAt("2027-01-02T07:00:00Z", "Mataró · 08:30 · Renfe")).toBe(
      "2027-01-02T07:30:00.000Z",
    );
    expect(pickupStartsAt("2027-01-02T07:00:00Z", "Barcelona · 08:00 · Arc de Triomf")).toBe(
      "2027-01-02T07:00:00.000Z",
    );
    expect(pickupStartsAt("2027-01-02T07:00:00Z", null)).toBe("2027-01-02T07:00:00Z");
  });

  it("searches Maps without the time", () => {
    expect(pickupMapUrl("Mataró · 08:30 · Estación de Renfe")).toBe(
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent("Mataró · Estación de Renfe")}`,
    );
  });

  it("uses a link in the line as the map button and hides it from the text", () => {
    const line = "Barcelona · 08:00 · Plaça de Catalunya · https://maps.app.goo.gl/abc123";
    expect(pickupLabel(line)).toBe("Barcelona · 08:00 · Plaça de Catalunya");
    expect(pickupMapUrl(line)).toBe("https://maps.app.goo.gl/abc123");
    expect(pickupMinutes(line)).toBe(480);
  });

  it("lists every point in the ticket email and marks the customer's", () => {
    const points = ["Barcelona · 08:00 · Arc de Triomf", "Mataró · 08:30 · Renfe"];
    const b = {
      id: "b1",
      reference: "BN-2026-0100",
      customerName: "Ana",
      email: "ana@example.com",
      phone: null,
      travellers: 1,
      totalCents: 3600,
      onlineCents: 2600,
      pickupNote: null,
      pickupPoint: points[1],
      departure: { startsAt: "2027-01-02T07:30:00Z", endsAt: null },
      tour: {
        slug: "pas-de-la-casa",
        title: "Pas de la Casa",
        meetingPoint: points[1],
        packingList: [],
        pickupPoints: points,
      },
    };
    const mail = ticketEmail(b, [], { ticket: "https://x/t", pdf: "https://x/p" });
    expect(mail.html).toContain("Arc de Triomf");
    expect(mail.html).toContain("(tu punto de subida)");
    expect(mail.text).toContain("- Mataró · 08:30 · Renfe (tu punto de subida)");
    expect(ownerAlertEmail(b).text).toContain("Punto de subida");
  });
});

describe("pickupPlace", () => {
  it("is the first part of the line, without time or link", () => {
    expect(
      pickupPlace("Mataró · 10:30 · Estación de Servicio Repsol · https://maps.app.goo.gl/x"),
    ).toBe("Mataró");
    expect(pickupPlace("Barcelona · 08:00 · Parada al lado de Plaça de Catalunya")).toBe(
      "Barcelona",
    );
    expect(pickupPlace("Estació del Nord")).toBe("Estació del Nord");
  });
});

describe("departureCities", () => {
  const base = {
    meetingPoint: null,
    mapUrl: null,
    fallbackPoint: "Parada al lado de Plaça de Catalunya, Barcelona",
    fallbackMapUrl: "https://maps.example/bcn",
  };

  it("groups pickup lines by town with time, spot and map link", () => {
    const cities = departureCities({
      ...base,
      pickupPoints: [
        "Barcelona · 08:00 · Parada al lado de Plaça de Catalunya · https://maps.app.goo.gl/a",
        "Mataró · 08:30 · Estación de Servicio Repsol · https://maps.app.goo.gl/b",
      ],
    });
    expect(cities).toEqual([
      {
        city: "Barcelona",
        time: "08:00",
        stops: [
          {
            city: "Barcelona",
            time: "08:00",
            place: "Parada al lado de Plaça de Catalunya",
            mapUrl: "https://maps.app.goo.gl/a",
          },
        ],
      },
      {
        city: "Mataró",
        time: "08:30",
        stops: [
          {
            city: "Mataró",
            time: "08:30",
            place: "Estación de Servicio Repsol",
            mapUrl: "https://maps.app.goo.gl/b",
          },
        ],
      },
    ]);
  });

  it("falls back to the single meeting point and its map link", () => {
    const [c] = departureCities({
      ...base,
      pickupPoints: [],
      meetingPoint: "Parada al lado de Plaça de Catalunya, Barcelona",
      mapUrl: "https://maps.app.goo.gl/x",
    });
    expect(c).toMatchObject({
      city: "Barcelona",
      stops: [
        { place: "Parada al lado de Plaça de Catalunya", mapUrl: "https://maps.app.goo.gl/x" },
      ],
    });
  });
});

describe("ticket-only [detail]", () => {
  const line = "Barcelona · 08:00 · Estación del Norte [andén 1] · https://maps.app.goo.gl/x";

  it("shows the detail on tickets and emails", () => {
    expect(pickupLabel(line)).toBe("Barcelona · 08:00 · Estación del Norte, andén 1");
  });

  it("hides the detail on the public site", () => {
    expect(pickupSiteLabel(line)).toBe("Barcelona · 08:00 · Estación del Norte");
    const [c] = departureCities({
      pickupPoints: [line],
      meetingPoint: null,
      mapUrl: null,
      fallbackPoint: "",
      fallbackMapUrl: "",
    });
    expect(c.stops[0]).toMatchObject({
      city: "Barcelona",
      time: "08:00",
      place: "Estación del Norte",
    });
  });
});
