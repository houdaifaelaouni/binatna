import { describe, expect, it } from "vitest";
import { cashCents, depositDue, onlineCents } from "@/lib/booking/quote";
import { paidRows } from "@/lib/email/templates";

describe("deposit + cash on the day", () => {
  it("depositDue only applies when the deposit is below the price", () => {
    expect(depositDue(null, 4000, 2)).toBeNull();
    expect(depositDue(4000, 4000, 2)).toBeNull();
    expect(depositDue(1000, 4000, 3)).toBe(3000);
  });
  it("splits online and cash", () => {
    expect(onlineCents({ total_cents: 8000, deposit_cents: null })).toBe(8000);
    expect(onlineCents({ total_cents: 8000, deposit_cents: 2000 })).toBe(2000);
    expect(cashCents({ total_cents: 8000, deposit_cents: 2000 })).toBe(6000);
    expect(cashCents({ total_cents: 8000 })).toBe(0);
  });
  it("emails show the cash part", () => {
    expect(paidRows({ totalCents: 8000 })).toHaveLength(1);
    expect(paidRows({ totalCents: 8000, onlineCents: 2000 }).map(([k]) => k)).toEqual([
      "Total",
      "Pagado online (señal)",
      "En efectivo el día del viaje",
    ]);
  });
});
