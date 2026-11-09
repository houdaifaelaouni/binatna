// Stripe-hosted payment links. Only public URLs live here: never a secret key.
//
// Each trip sells its seats through up to two payment links. Each link covers one block of places
// (for example 20 + 20 for a 40-seat coach). Staff send link 1 until its block is sold, then link 2.
// A link can also be set with VITE_STRIPE_LINK_<TRIP>_1 / _2 (for example VITE_STRIPE_LINK_ANDORRA_2).
const env = import.meta.env as Record<string, string | undefined>;

export type PayLink = { url: string; places: number };

const BLOCK = 20;

const BUILT_IN: Record<string, string[]> = {
  andorra: ["https://buy.stripe.com/14A7sL9aw0creoD673cbC0S", ""],
  montserrat: ["", ""],
  "costa-brava": ["", ""],
  girona: ["", ""],
  pyrenees: ["", ""],
};

const envKey = (tripId: string, n: number) => `VITE_STRIPE_LINK_${tripId.toUpperCase().replace(/[^A-Z0-9]/g, "_")}_${n}`;

/** The configured links for a trip, in the order staff should send them. */
export function paymentLinks(tripId: string): PayLink[] {
  const built = BUILT_IN[tripId] ?? [];
  return [1, 2]
    .map((n) => ({ url: env[envKey(tripId, n)] || built[n - 1] || "", places: BLOCK }))
    .filter((l) => l.url);
}

/** Total seats on sale through the payment links (null when no link is set). */
export function linkCapacity(tripId: string): number | null {
  const links = paymentLinks(tripId);
  return links.length ? links.length * BLOCK : null;
}

/** The link to send when `sold` places are already paid: link 1 until its block is full, then link 2. */
export function pickLink(tripId: string, sold: number): number {
  const links = paymentLinks(tripId);
  let covered = 0;
  for (let i = 0; i < links.length; i++) {
    covered += links[i].places;
    if (sold < covered) return i;
  }
  return Math.max(0, links.length - 1);
}

export function paymentLinkFor(tripId: string): string | null {
  return paymentLinks(tripId)[0]?.url ?? null;
}

/** A payment link tagged with the booking reference, so the webhook can match the payment. */
export function stripeUrl(tripId: string, requestId: string, email?: string, linkIndex = 0): string | null {
  const base = paymentLinks(tripId)[linkIndex]?.url;
  if (!base) return null;
  const url = new URL(base);
  url.searchParams.set("client_reference_id", requestId);
  if (email) url.searchParams.set("prefilled_email", email);
  return url.toString();
}
