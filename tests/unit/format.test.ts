import { describe, expect, it } from "vitest";
import { dateParts, formatTime, isTimeTbc } from "@/lib/tours/format";

describe("dateParts", () => {
  it("returns the Madrid day and a short month without the dot", () => {
    expect(dateParts("2026-11-15T07:00:00Z")).toEqual({ day: "15", month: "nov" });
  });

  it("uses Madrid time near midnight UTC", () => {
    expect(dateParts("2026-11-14T23:30:00Z")).toEqual({ day: "15", month: "nov" });
  });
});

describe("time to be confirmed (start at second :01)", () => {
  const tbc = "2027-01-16T08:00:01.000Z";
  it("prints a placeholder instead of the time", () => {
    expect(isTimeTbc(tbc)).toBe(true);
    expect(formatTime(tbc)).toBe("hora por confirmar");
    expect(formatTime(tbc, "fr")).toBe("heure à confirmer");
  });
  it("keeps normal times", () => {
    expect(isTimeTbc("2027-01-16T08:00:00.000Z")).toBe(false);
    expect(formatTime("2027-01-16T08:00:00.000Z")).toBe("09:00");
  });
});
