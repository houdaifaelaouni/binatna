import type { Locale } from "@/lib/i18n/config";
import { createT } from "@/lib/i18n/translate";
import { formatPrice } from "@/lib/tours/format";

/**
 * Deposit online + rest in cash (owner plan, stage 7). Renders nothing when
 * everything is paid online, so trips without a deposit look as before.
 */
export function DepositLines({
  totalCents,
  onlineCents,
  locale,
  paid = false,
  className = "",
}: {
  totalCents: number;
  onlineCents: number;
  locale: Locale;
  /** After payment: "Pagado online" instead of "A pagar ahora". */
  paid?: boolean;
  className?: string;
}) {
  const t = createT(locale);
  const cash = totalCents - onlineCents;
  if (onlineCents <= 0 || cash <= 0) return null;
  return (
    <dl className={`grid gap-1.5 text-sm ${className}`}>
      <div className="flex items-baseline justify-between gap-4">
        <dt className="text-tertiary">
          {paid ? t("Pagado online (señal)") : t("A pagar ahora (señal)")}
        </dt>
        <dd className="font-semibold text-primary">{formatPrice(onlineCents, locale)}</dd>
      </div>
      <div className="flex items-baseline justify-between gap-4">
        <dt className="text-tertiary">{t("En efectivo el día del viaje")}</dt>
        <dd className="font-semibold text-primary">{formatPrice(cash, locale)}</dd>
      </div>
    </dl>
  );
}
