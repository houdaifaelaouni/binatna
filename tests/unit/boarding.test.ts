import { beforeAll, describe, expect, it } from "vitest";
import { whatsappTicketHref } from "@/lib/tickets/display";

describe("WhatsApp ticket link", () => {
  it("adds +34 to Spanish mobiles and keeps international numbers", () => {
    expect(whatsappTicketHref("666 69 69 54", "hola")).toBe("https://wa.me/34666696954?text=hola");
    expect(whatsappTicketHref("+33 6 12 34 56 78", "x")).toBe("https://wa.me/33612345678?text=x");
    expect(whatsappTicketHref("0034666696954", "x")).toBe("https://wa.me/34666696954?text=x");
    expect(whatsappTicketHref(null, "x")).toBeNull();
    expect(whatsappTicketHref("123", "x")).toBeNull();
  });
});

describe("driver links", () => {
  beforeAll(() => {
    process.env.DRIVER_LINK_SECRET = "test-secret";
  });

  it("accepts only the key of its own departure", async () => {
    const { driverKey, isDriverKey } = await import("@/lib/tickets/driver");
    const a = "00000000-0000-4000-8000-00000000000a";
    const b = "00000000-0000-4000-8000-00000000000b";
    expect(isDriverKey(a, driverKey(a))).toBe(true);
    expect(isDriverKey(b, driverKey(a))).toBe(false);
    expect(isDriverKey(a, "")).toBe(false);
  });

  it("reads the reference from any ticket QR", async () => {
    const { referenceFromScan } = await import("@/lib/tickets/driver");
    expect(referenceFromScan("https://binatnaa.com/admin/billetes/BN-2026-0042")).toBe(
      "BN-2026-0042",
    );
    expect(referenceFromScan("BINATNA:bn-2026-0007")).toBe("BN-2026-0007");
    expect(referenceFromScan("%E0%A4%A")).toBeNull();
    expect(referenceFromScan("hello")).toBeNull();
  });

  it("reads the seat of a per-passenger QR; old QRs have none", async () => {
    const { ticketFromScan } = await import("@/lib/tickets/driver");
    expect(ticketFromScan("https://binatnaa.com/admin/billetes/BN-2026-0042?p=2")).toEqual({
      reference: "BN-2026-0042",
      seat: 2,
    });
    expect(ticketFromScan("https://binatnaa.com/admin/billetes/BN-2026-0042")).toEqual({
      reference: "BN-2026-0042",
      seat: null,
    });
    expect(ticketFromScan("BN-2026-0042?p=0")?.seat).toBeNull();
    expect(ticketFromScan("BN-2026-0042?p=abc")?.seat).toBeNull();
    expect(ticketFromScan("nothing")).toBeNull();
  });

  it("puts the seat in the QR link only for per-passenger tickets", async () => {
    const { checkinUrl } = await import("@/lib/tickets/codes");
    expect(checkinUrl("BN-2026-0042", 3)).toMatch(/\/admin\/billetes\/BN-2026-0042\?p=3$/);
    expect(checkinUrl("BN-2026-0042")).toMatch(/\/admin\/billetes\/BN-2026-0042$/);
  });
});
