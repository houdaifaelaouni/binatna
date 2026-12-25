import { describe, expect, it } from "vitest";
import { joinPhone, phoneLooksValid, splitPhone, TOP_COUNTRIES } from "@/lib/phone/countries";

describe("phone country picker", () => {
  it("puts Spain, Morocco, then Algeria, Saudi Arabia, Tunisia, Egypt first", () => {
    expect(TOP_COUNTRIES.slice(0, 6)).toEqual(["ES", "MA", "DZ", "SA", "TN", "EG"]);
  });
  it("joins the code and the number, dropping a trunk 0", () => {
    expect(joinPhone("ES", "612 34 56 78")).toBe("+34 612345678");
    expect(joinPhone("MA", "0612345678")).toBe("+212 612345678");
    expect(joinPhone("ES", "")).toBe("");
  });
  it("reads a stored or pasted number back", () => {
    expect(splitPhone("+212 612345678")).toEqual({ country: "MA", rest: "612345678" });
    expect(splitPhone("0034612345678")).toEqual({ country: "ES", rest: "612345678" });
    expect(splitPhone("612345678")).toEqual({ country: "ES", rest: "612345678" });
  });
  it("checks the length for Spain and Morocco", () => {
    expect(phoneLooksValid("+34 612345678")).toBe(true);
    expect(phoneLooksValid("+34 61234567")).toBe(false);
    expect(phoneLooksValid("+212 612345678")).toBe(true);
    expect(phoneLooksValid("+44 7911123456")).toBe(true);
  });
});
