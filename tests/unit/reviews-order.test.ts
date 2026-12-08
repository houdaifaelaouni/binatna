import { describe, expect, it } from "vitest";
import { pickFeatured } from "@/lib/content/reviews";

const r = (id: string, displayOrder: number | null, text = "x", featured = false) => ({
  id,
  text,
  featured,
  tourId: null,
  displayOrder,
});

describe("pickFeatured with the owner's order", () => {
  it("puts numbered reviews first, in their order, and keeps every other review", () => {
    const all = [r("a", null, "long text here"), r("b", 2), r("c", null), r("d", 1), r("e", 3)];
    const { featured, rest } = pickFeatured(all, 2);
    expect(featured.map((x) => x.id)).toEqual(["d", "b"]);
    expect(rest.map((x) => x.id)).toEqual(["e", "a", "c"]);
  });

  it("fills free places as before when fewer are numbered", () => {
    const all = [r("a", null, "short"), r("b", null, "the longest one"), r("c", 1)];
    const { featured, rest } = pickFeatured(all, 2);
    expect(featured.map((x) => x.id)).toEqual(["c", "b"]);
    expect(rest.map((x) => x.id)).toEqual(["a"]);
  });
});
