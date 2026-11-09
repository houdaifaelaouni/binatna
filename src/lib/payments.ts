// Stripe-hosted payment links. Only public URLs live here: never a secret key.
const env = import.meta.env as Record<string, string | undefined>;

// Built-in default for Andorra. Paste the live €35 payment link here (or set VITE_STRIPE_LINK_ANDORRA).
const BUILT_IN: Record<string, string> = {
  andorra: "",
};

export function paymentLinkFor(tripId: string): string | null {
  const key = `VITE_STRIPE_LINK_${tripId.toUpperCase().replace(/[^A-Z0-9]/g, "_")}`;
  return env[key] || BUILT_IN[tripId] || env.VITE_STRIPE_PAYMENT_LINK || null;
}

export function stripeUrl(tripId: string, requestId: string, email?: string): string | null {
  const base = paymentLinkFor(tripId);
  if (!base) return null;
  const url = new URL(base);
  url.searchParams.set("client_reference_id", requestId);
  if (email) url.searchParams.set("prefilled_email", email);
  return url.toString();
}
