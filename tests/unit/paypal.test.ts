import { describe, expect, it } from "vitest";
import { approveLink, buildOrder, buildRefund, interpretCapture } from "@/lib/payments/paypal";

const captured = (status: string, value = "26.00", currency = "EUR") => ({
  id: "PP-ORDER-1",
  status: "COMPLETED",
  purchase_units: [
    {
      reference_id: "ORDER1",
      payments: {
        captures: [
          { id: "CAP1", status, custom_id: "ORDER1", amount: { value, currency_code: currency } },
        ],
      },
    },
  ],
});

describe("PayPal order", () => {
  it("charges the amount in euros, no shipping, back to our return page", () => {
    const o = buildOrder({
      order: "ORDER1",
      amountCents: 2600,
      description: "BN-1 · Andorra",
      returnUrl: "https://x/ret",
      cancelUrl: "https://x/ko",
      locale: "fr",
    });
    expect(o.intent).toBe("CAPTURE");
    expect(o.purchase_units[0].amount).toEqual({ currency_code: "EUR", value: "26.00" });
    expect(o.purchase_units[0].custom_id).toBe("ORDER1");
    const ctx = o.payment_source.paypal.experience_context;
    expect(ctx.shipping_preference).toBe("NO_SHIPPING");
    expect(ctx.return_url).toBe("https://x/ret");
    expect(ctx.locale).toBe("fr-FR");
  });

  it("finds the approval link", () => {
    expect(
      approveLink({
        links: [
          { rel: "self", href: "a" },
          { rel: "payer-action", href: "b" },
        ],
      }),
    ).toBe("b");
    expect(approveLink({ links: [] })).toBeNull();
  });

  it("builds a refund in euros", () => {
    expect(buildRefund(1050)).toEqual({ amount: { currency_code: "EUR", value: "10.50" } });
  });
});

describe("PayPal capture", () => {
  it("confirms a completed capture with our order and amount", () => {
    const r = interpretCapture(captured("COMPLETED"));
    expect(r).toMatchObject({ order: "ORDER1", authorized: true, amountCents: 2600 });
    expect(r?.payload.capture_id).toBe("CAP1");
  });
  it("fails a declined capture", () => {
    expect(interpretCapture(captured("DECLINED"))?.authorized).toBe(false);
  });
  it("ignores a capture still pending at PayPal", () => {
    expect(interpretCapture(captured("PENDING"))).toBeNull();
  });
  it("never reads an amount in another currency as euros", () => {
    expect(interpretCapture(captured("COMPLETED", "26.00", "USD"))?.amountCents).toBeNull();
  });
});
