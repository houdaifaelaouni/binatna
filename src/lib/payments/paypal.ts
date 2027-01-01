/**
 * PayPal over plain HTTPS (no SDK), straight to the owner's own PayPal
 * business account: Orders v2 (create, then capture when the customer comes
 * back) and refunds on the capture. The money never passes through Stripe.
 */
export const PAYPAL_URLS = {
  live: "https://api-m.paypal.com",
  sandbox: "https://api-m.sandbox.paypal.com",
} as const;

export type PaypalCredentials = { clientId: string; clientSecret: string };

const euros = (cents: number) => (cents / 100).toFixed(2);

/** PayPal page language per site language (PayPal has no Darija, so Arabic). */
const PAYPAL_LOCALE: Record<string, string> = {
  es: "es-ES",
  fr: "fr-FR",
  en: "en-GB",
  ar: "ar-EG",
  arb: "ar-EG",
};

/** JSON body for POST /v2/checkout/orders: one line, EUR, pay now, no shipping. */
export function buildOrder(payment: {
  order: string;
  amountCents: number;
  description: string;
  returnUrl: string;
  cancelUrl: string;
  locale?: string;
}) {
  return {
    intent: "CAPTURE",
    purchase_units: [
      {
        reference_id: payment.order,
        custom_id: payment.order,
        invoice_id: payment.order,
        description: payment.description.slice(0, 127),
        amount: { currency_code: "EUR", value: euros(payment.amountCents) },
      },
    ],
    payment_source: {
      paypal: {
        experience_context: {
          brand_name: "Binatna",
          locale: PAYPAL_LOCALE[payment.locale ?? "es"] ?? "es-ES",
          landing_page: "LOGIN",
          user_action: "PAY_NOW",
          shipping_preference: "NO_SHIPPING",
          return_url: payment.returnUrl,
          cancel_url: payment.cancelUrl,
        },
      },
    },
  };
}

/** The link the customer opens to approve the payment on PayPal. */
export function approveLink(order: { links?: { rel?: string; href?: string }[] }): string | null {
  const link = order.links?.find((l) => l.rel === "payer-action" || l.rel === "approve");
  return link?.href ?? null;
}

type PaypalOrder = {
  id?: string;
  status?: string;
  purchase_units?: {
    custom_id?: string;
    reference_id?: string;
    payments?: {
      captures?: {
        id?: string;
        status?: string;
        custom_id?: string;
        amount?: { value?: string; currency_code?: string };
      }[];
    };
  }[];
};

export type PaypalResult = {
  order: string;
  eventKey: string;
  authorized: boolean;
  amountCents: number | null;
  payload: Record<string, string>;
};

/**
 * What a captured (or fetched) PayPal order means for a booking. Only a
 * COMPLETED capture confirms; a DECLINED or FAILED one fails the payment.
 * Anything else (still pending at PayPal, not approved) is null.
 */
export function interpretCapture(json: PaypalOrder): PaypalResult | null {
  const unit = json.purchase_units?.[0];
  const capture = unit?.payments?.captures?.[0];
  const order = capture?.custom_id || unit?.custom_id || unit?.reference_id || "";
  if (!order || !capture?.id) return null;
  const status = capture.status ?? "";
  const authorized = status === "COMPLETED";
  if (!authorized && status !== "DECLINED" && status !== "FAILED") return null;
  const value = Number(capture.amount?.value);
  const amountCents =
    capture.amount?.currency_code === "EUR" && Number.isFinite(value)
      ? Math.round(value * 100)
      : null;
  return {
    order,
    eventKey: `paypal:${capture.id}:${status}`,
    authorized,
    amountCents,
    payload: {
      paypal_order: String(json.id ?? ""),
      capture_id: capture.id,
      status,
      amount: capture.amount?.value ?? "",
      currency: capture.amount?.currency_code ?? "",
    },
  };
}

/** JSON body for POST /v2/payments/captures/{id}/refund. */
export function buildRefund(amountCents: number) {
  return { amount: { currency_code: "EUR", value: euros(amountCents) } };
}
