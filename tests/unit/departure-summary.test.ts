import { describe, expect, it } from "vitest";
import { createT } from "@/lib/i18n/translate";
import { locales } from "@/lib/i18n/config";
import { site } from "@/lib/site";

describe("general departure line (home, contact, footer)", () => {
  it("names both stops, Barcelona and Mataró", () => {
    expect(site.departureSummary).toContain("Plaça de Catalunya");
    expect(site.departureSummary).toContain("Mataró");
  });

  it.each(locales.filter((l) => l !== "es"))("is translated in %s", (locale) => {
    const out = createT(locale)(site.departureSummary);
    expect(out).not.toBe(site.departureSummary);
    expect(out).toContain("Repsol");
  });
});
