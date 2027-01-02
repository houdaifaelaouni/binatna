import { describe, expect, it } from "vitest";
import { nextDepartureLine } from "@/lib/tours/format";
import { createT } from "@/lib/i18n/translate";

describe("nextDepartureLine", () => {
  it("keeps 'a las 08:00' when the time is fixed", () => {
    const line = nextDepartureLine(createT("es"), "2027-01-16T07:00:00.000Z", "es");
    expect(line).toMatch(/^Próxima salida: .+ a las 08:00$/);
  });

  it("never writes 'a las hora por confirmar' while the time is TBC", () => {
    const line = nextDepartureLine(createT("es"), "2027-01-16T08:15:01.000Z", "es");
    expect(line).not.toContain("a las hora");
    expect(line).toMatch(/^Próxima salida: .+ · hora por confirmar$/);
  });

  it("translates the label in other languages", () => {
    const line = nextDepartureLine(createT("en"), "2027-01-16T08:15:01.000Z", "en");
    expect(line.startsWith("Next departure: ")).toBe(true);
    expect(line).not.toContain(" at ");
  });
});
