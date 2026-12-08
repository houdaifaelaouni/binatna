import { describe, expect, it } from "vitest";
import { clip, pageMeta } from "@/lib/i18n/seo";

describe("pageMeta", () => {
  it("does not repeat the brand when the admin title already has it", () => {
    expect(pageMeta("es", "/", { title: "Excursiones | Binatna" }).title).toEqual({
      absolute: "Excursiones | Binatna",
    });
    expect(pageMeta("es", "/blog", { title: "Blog" }).title).toBe("Blog");
  });

  it("gives every page canonical, hreflang, Open Graph and a fallback image", () => {
    const m = pageMeta("fr", "/excursiones/x", { title: "X" });
    expect(m.alternates?.canonical).toBe("/en/excursiones/x");
    expect(m.alternates?.languages).toMatchObject({
      es: "/excursiones/x",
      "x-default": "/excursiones/x",
    });
    expect(m.openGraph).toMatchObject({
      url: "/en/excursiones/x",
      locale: "en_GB",
      title: "X | Binatna",
    });
    expect(JSON.stringify(m.openGraph?.images)).toContain("hero-poster-v3.jpg");
  });
});

describe("clip", () => {
  it("cuts long descriptions on a word boundary", () => {
    const out = clip("palabra ".repeat(40))!;
    expect(out.length).toBeLessThanOrEqual(160);
    expect(out.endsWith("palabra…")).toBe(true);
    expect(clip("  ")).toBeUndefined();
  });
});
