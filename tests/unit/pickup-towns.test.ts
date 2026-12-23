import { describe, expect, it } from "vitest";
import { pickupTowns } from "@/lib/booking/pickup";

describe("pickupTowns (trip cards)", () => {
  it("lists each town once, in order", () => {
    expect(
      pickupTowns([
        "Barcelona · 08:00 · Parada al lado de Plaça de Catalunya · https://maps.app.goo.gl/wYhPp2Zf6cc6NRmq7",
        "Mataró · 08:30 · Estación de Servicio Repsol · https://maps.app.goo.gl/Nk1y1NT7q3uqTP1o6",
      ]),
    ).toEqual(["Barcelona", "Mataró"]);
  });

  it("is empty for a trip without boarding points", () => {
    expect(pickupTowns([])).toEqual([]);
  });
});
