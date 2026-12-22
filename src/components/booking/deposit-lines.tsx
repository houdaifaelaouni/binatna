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
    <div
      className={`rounded-2xl bg-mint/10 p-4 ring-1 ring-mint/40 ring-inset ${className}`}
      data-testid="deposit-lines"
    >
      <dl className="grid gap-1.5 text-sm">
        <div className="flex items-baseline justify-between gap-4">
          <dt className="text-fg-secondary">
            {paid ? t("Pagado online (señal)") : t("A pagar ahora (señal)")}
          </dt>
          <dd className="text-base font-semibold text-fg-primary">
            {formatPrice(onlineCents, locale)}
          </dd>
        </div>
        <div className="flex items-baseline justify-between gap-4">
          <dt className="text-fg-secondary">{t("En efectivo el día del viaje")}</dt>
          <dd className="text-base font-semibold text-fg-primary">{formatPrice(cash, locale)}</dd>
        </div>
      </dl>
      <p className="mt-2 text-xs text-fg-secondary">
        {paid
          ? t("Recuerda llevar {cash} en efectivo: los pagas al subir al autocar.", {
              cash: formatPrice(cash, locale),
            })
          : t(
              "Hoy pagas solo la señal con tarjeta. Los {cash} restantes los pagas en efectivo al subir al autocar.",
              { cash: formatPrice(cash, locale) },
            )}
      </p>
    </div>
  );
}
