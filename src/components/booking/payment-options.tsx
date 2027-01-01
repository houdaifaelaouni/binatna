"use client";

import { Lock, ShieldCheck } from "lucide-react";
import Image from "next/image";
import type { ReactNode } from "react";
import { PAYMENT_METHODS } from "@/lib/brand-assets";
import { cn } from "@/lib/cn";
import { BizumBadge } from "./bizum-badge";
import { useT } from "@/components/i18n/provider";
import type { PayMethod, PaymentProvider } from "@/lib/payments/config";

/** Brand marks (files in public/brand/payments). */
function Logo({ src, alt, className }: { src: string; alt: string; className?: string }) {
  return (
    <Image
      src={src}
      alt={alt}
      width={120}
      height={48}
      unoptimized
      className={cn("h-5 w-auto", className)}
    />
  );
}

const PaypalLogo = ({ className }: { className?: string }) => (
  <Logo src="/brand/payments/paypal.svg" alt="PayPal" className={className} />
);
const StripeLogo = ({ className }: { className?: string }) => (
  <Logo src="/brand/payments/stripe.svg" alt="Stripe" className={className} />
);
const ApplePayLogo = ({ className }: { className?: string }) => (
  <Logo src="/brand/payments/apple-pay.svg" alt="Apple Pay" className={className} />
);

function RedsysMark() {
  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary" dir="ltr">
      <span aria-hidden className="size-4 rounded-full bg-[#E3761C]" />
      Redsys
    </span>
  );
}

/**
 * The payment methods as selectable cards (card, Bizum, Stripe with Apple Pay,
 * PayPal), followed by a "100 % seguro" row with the brand marks. Used on the
 * checkout and again on the pay page, so the customer sees the same list.
 * The radios are named `payMethod`.
 */
export function PaymentOptions({
  methods,
  provider,
  defaultMethod,
  className,
}: {
  methods: PayMethod[];
  provider: PaymentProvider | "choice" | null;
  defaultMethod?: PayMethod | null;
  className?: string;
}) {
  const t = useT();
  const selected = defaultMethod && methods.includes(defaultMethod) ? defaultMethod : methods[0];

  if (!methods.length)
    return (
      <fieldset className={cn("mt-6", className)}>
        <legend className="mb-3 text-sm font-semibold text-primary">{t("Método de pago")}</legend>
        <p className="rounded-2xl p-4 text-sm text-tertiary ring-1 ring-secondary ring-inset">
          {t("Pago con tarjeta no disponible ahora mismo")}
        </p>
      </fieldset>
    );

  const option = (
    method: PayMethod,
  ): { title: string; hint: string; mark?: ReactNode; extra?: ReactNode } => {
    switch (method) {
      case "card":
        return {
          title: "Tarjeta de crédito o débito",
          hint: "Pago seguro con tarjeta",
          extra: (
            <ul className="mt-3 flex flex-wrap gap-2" aria-label={t("Tarjetas aceptadas")}>
              {PAYMENT_METHODS.map((m) => (
                <li key={m.name}>
                  <Image
                    src={m.src}
                    alt={m.name}
                    width={72}
                    height={45}
                    className="h-6 w-auto rounded ring-1 ring-secondary ring-inset"
                  />
                </li>
              ))}
            </ul>
          ),
        };
      case "bizum":
        return {
          title: "Bizum",
          hint: "Paga con tu móvil, sin tarjeta",
          mark: <BizumBadge className="text-sm" />,
        };
      case "stripe":
        return {
          title: "Stripe",
          hint: "Tarjeta o Apple Pay",
          mark: (
            <span className="flex items-center gap-2" dir="ltr">
              <ApplePayLogo className="h-5" />
              <StripeLogo className="h-6" />
            </span>
          ),
        };
      case "paypal":
        return {
          title: "PayPal",
          hint: "Pago seguro con tu cuenta PayPal",
          mark: <PaypalLogo className="h-5" />,
        };
    }
  };

  return (
    <fieldset className={cn("mt-6", className)}>
      <legend className="mb-3 text-sm font-semibold text-primary">{t("Método de pago")}</legend>
      <div className="grid gap-3">
        {methods.map((method) => {
          const o = option(method);
          return (
            <label
              key={method}
              className="flex cursor-pointer items-start gap-3 rounded-2xl bg-primary p-4 ring-1 ring-secondary ring-inset has-[:checked]:ring-2 has-[:checked]:ring-brand"
            >
              <input
                type="radio"
                name="payMethod"
                value={method}
                defaultChecked={method === selected}
                className="mt-1 size-4 shrink-0 accent-brand-600"
              />
              <span className="min-w-0 flex-1">
                <span className="flex items-start justify-between gap-3">
                  <span className="font-semibold text-primary">{t(o.title)}</span>
                  {o.mark && <span className="shrink-0">{o.mark}</span>}
                </span>
                <span className="mt-0.5 flex items-center gap-1.5 text-sm text-tertiary">
                  <Lock aria-hidden className="size-3.5 shrink-0" />
                  {t(o.hint)}
                </span>
                {o.extra}
              </span>
            </label>
          );
        })}
      </div>
      <TrustRow methods={methods} provider={provider} />
    </fieldset>
  );
}

/** "Pago 100 % seguro…" with the marks of the gateways that take the money. */
function TrustRow({
  methods,
  provider,
}: {
  methods: PayMethod[];
  provider: PaymentProvider | "choice" | null;
}) {
  const t = useT();
  const chip = "flex h-9 items-center rounded-lg bg-primary px-3 ring-1 ring-secondary ring-inset";
  const chips: ReactNode[] = [];
  if (methods.includes("paypal"))
    chips.push(
      <li key="paypal" className={chip}>
        <PaypalLogo className="h-4" />
      </li>,
    );
  if (methods.includes("bizum"))
    chips.push(
      <li key="bizum" className={chip}>
        <BizumBadge />
      </li>,
    );
  if (methods.includes("stripe") || provider === "stripe")
    chips.push(
      <li key="stripe" className={chip}>
        <StripeLogo className="h-5" />
      </li>,
      <li key="applepay" className={chip}>
        <ApplePayLogo className="h-5" />
      </li>,
    );
  if (provider === "redsys")
    chips.push(
      <li key="redsys" className={chip}>
        <RedsysMark />
      </li>,
    );
  return (
    <div className="mt-4">
      <p className="flex items-start gap-2 text-sm font-semibold text-primary">
        <ShieldCheck aria-hidden className="mt-0.5 size-5 shrink-0 text-success-primary" />
        {t("Pago 100 % seguro con apps bancarias verificadas")}
      </p>
      {chips.length > 0 && <ul className="mt-3 flex flex-wrap gap-2">{chips}</ul>}
    </div>
  );
}
