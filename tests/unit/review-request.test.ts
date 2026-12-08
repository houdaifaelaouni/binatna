import { describe, expect, it } from "vitest";
import { reviewRequestEmail, type EmailBooking } from "@/lib/email/templates";
import { settingsFromRows } from "@/lib/settings";

const booking: EmailBooking = {
  id: "6e16dbcc-5848-4289-8bcb-e49a04d25306",
  reference: "BN-2026-0002",
  customerName: "Ana <b>López",
  email: "ana@example.com",
  phone: null,
  travellers: 2,
  totalCents: 7000,
  pickupNote: null,
  departure: { startsAt: "2026-12-06T08:30:00Z", endsAt: null },
  tour: { slug: "andorra", title: "Andorra la Vella", meetingPoint: null, packingList: [] },
};

describe("review request email", () => {
  const url = "https://g.page/r/abc123/review";
  const mail = reviewRequestEmail(booking, url);

  it("greets by first name, escaped, and links the review form", () => {
    expect(mail.html).toContain("Ana &lt;b&gt;López".split(" ")[0]);
    expect(mail.html).not.toContain("<b>López");
    expect(mail.html).toContain(`href="${url}"`);
    expect(mail.text).toContain(url);
    expect(mail.subject).toContain("Andorra la Vella");
  });

  it("offers no reward for the review (Google policy)", () => {
    expect(mail.html).not.toMatch(/descuento|regalo|discount/i);
  });
});

describe("review_url setting", () => {
  it("keeps https links only", () => {
    expect(
      settingsFromRows([{ key: "review_url", value: "https://g.page/r/x/review" }]).reviewUrl,
    ).toBe("https://g.page/r/x/review");
    expect(
      settingsFromRows([{ key: "review_url", value: "javascript:alert(1)" }]).reviewUrl,
    ).toBeNull();
    expect(settingsFromRows([]).reviewUrl).toBeNull();
  });
});
