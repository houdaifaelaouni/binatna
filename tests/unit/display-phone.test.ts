import { describe, expect, it } from "vitest";
import { displayPhone, telHref } from "@/lib/admin/phone";

describe("displayPhone", () => {
  it("adds +34 to Spanish 9-digit numbers", () => {
    expect(displayPhone("612345678")).toBe("+34 612 345 678");
    expect(displayPhone("612 34 56 78")).toBe("+34 612 345 678");
  });
  it("keeps the code the customer typed", () => {
    expect(displayPhone("+212612345678")).toBe("+212 612345678");
    expect(displayPhone("00213 555 12 34 56")).toBe("+213 555123456");
    expect(displayPhone("+44 7700 900123")).toBe("+44 7700900123");
    expect(displayPhone("+34 612 34 56 78")).toBe("+34 612 345 678");
  });
  it("shows numbers without a code as typed", () => {
    expect(displayPhone("0612345678")).toBe("0612345678");
    expect(displayPhone("")).toBeNull();
  });
  it("builds tel links", () => {
    expect(telHref("+34 612 345 678")).toBe("tel:+34612345678");
  });
});
