"use client";

import { PhoneInput } from "@/components/ui/phone-input";
import { useLocale, useT } from "@/components/i18n/provider";
import Link from "@/components/i18n/link";
import { useActionState, useEffect, useRef } from "react";
import { track } from "@/lib/tracking/client";
import { FormAlert } from "@/components/forms/form-bits";
import { Checkbox, Input, Textarea } from "@/components/ui/field";
import { buttonClasses } from "@/components/ui/button";
import { startCartCheckout } from "@/lib/booking/actions";
import type { CartCheckoutState } from "@/lib/booking/schema";
import { useCart } from "@/lib/cart/store";
import { formatDateLong, formatPrice } from "@/lib/tours/format";
import { cartTotal, useCartLines } from "./use-cart-lines";
import { FormCard } from "@/components/booking/checkout-ui";
import { PaymentOptions } from "@/components/booking/payment-options";
import type { PayMethod, PaymentProvider } from "@/lib/payments/config";
import { CompanionFields } from "@/components/booking/companion-fields";
import { pickupLabel } from "@/lib/booking/pickup";

export function CartCheckout({
  provider,
  methods = [],
}: {
  provider: PaymentProvider | "choice" | null;
  methods?: PayMethod[];
}) {
  const items = useCart();
  const { lines, loading, empty } = useCartLines();
  const locale = useLocale();
  const t = useT();
  const [state, action, pending] = useActionState<CartCheckoutState, FormData>(startCartCheckout, {
    status: "idle",
  });
  const errors = state.status === "error" ? state.fieldErrors : {};
  const values = state.status === "error" ? state.values : {};
  const missingCompanions = (state.status === "error" && state.missingCompanions) || [];
  const missingPickup = (state.status === "error" && state.missingPickup) || [];
  const tracked = useRef(false);
  useEffect(() => {
    if (tracked.current || loading || !lines.length) return;
    tracked.current = true;
    track("InitiateCheckout", {
      items: lines.map((l) => ({
        id: l.tourSlug,
        name: l.title,
        priceCents: l.unitCents,
        quantity: l.travellers,
      })),
    });
  }, [loading, lines]);

  if (empty) {
    return (
      <div className="max-w-xl">
        <p className="text-tertiary">{t("Tu carrito está vacío.")}</p>
        <Link href="/ofertas-de-viajes" className={buttonClasses({}, "mt-4")}>
          {t("Ver excursiones")}
        </Link>
      </div>
    );
  }

  const blocked = lines.some((l) => l.problem);
  const total = cartTotal(lines);

  return (
    <form
      action={action}
      noValidate
      className="mt-2 grid gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1fr)_400px]"
    >
      <input type="hidden" name="items" value={JSON.stringify(items)} />
      <input type="hidden" name="locale" value={locale} />
      <div aria-hidden className="absolute -start-[9999px] h-px w-px overflow-hidden">
        <label>
          {t("Empresa")}
          <input type="text" name="company" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className="space-y-6">
        {state.status === "error" && <FormAlert message={state.message} />}
        <FormCard title="Detalles de facturación">
          <Input
            label={t("Nombre y apellidos")}
            name="name"
            autoComplete="name"
            required
            defaultValue={values.name}
            error={errors.name ? t(errors.name) : undefined}
          />
          <PhoneInput
            label={t("Teléfono")}
            name="phone"
            required
            defaultValue={values.phone}
            error={errors.phone ? t(errors.phone) : undefined}
          />
          <Input
            label={t("Dirección de correo electrónico")}
            name="email"
            type="email"
            autoComplete="email"
            required
            defaultValue={values.email}
            error={errors.email ? t(errors.email) : undefined}
            hint={t(
              "Revisa bien tu email: te enviaremos ahí tu billete, que tendrás que mostrar el día de la excursión.",
            )}
          />
        </FormCard>
        {lines
          .filter((l) => !l.problem && (l.travellers > 1 || l.pickupPoints.length > 0))
          .map((l) => (
            <FormCard key={l.departureId} title={l.title}>
              {l.startsAt && (
                <p className="-mt-3 text-sm text-tertiary first-letter:uppercase">
                  {formatDateLong(l.startsAt, locale)} · {l.travellers}{" "}
                  {l.travellers === 1 ? t("pasajero") : t("pasajeros")}
                </p>
              )}
              {l.pickupPoints.length > 0 && (
                <fieldset>
                  <input type="hidden" name={`pickupRequired:${l.departureId}`} value="1" />
                  <legend className="mb-3 text-sm font-semibold text-primary">
                    {t("¿Desde dónde subes?")}
                  </legend>
                  <div className="grid gap-3">
                    {l.pickupPoints.map((point, i) => (
                      <label
                        key={point}
                        className="flex cursor-pointer items-start gap-3 rounded-xl p-4 ring-1 ring-secondary ring-inset has-[:checked]:bg-brand-primary_alt has-[:checked]:ring-2 has-[:checked]:ring-brand"
                      >
                        <input
                          type="radio"
                          name={`pickupPoint:${l.departureId}`}
                          value={point}
                          required
                          defaultChecked={l.pickupPoints.length === 1 && i === 0}
                          className="mt-1 size-4 accent-brand-600"
                        />
                        <span className="text-sm text-primary">{pickupLabel(point)}</span>
                      </label>
                    ))}
                  </div>
                  {missingPickup.includes(l.departureId) && (
                    <p className="mt-2 text-sm text-error-primary" role="alert">
                      {t("Elige desde dónde subes al autocar.")}
                    </p>
                  )}
                </fieldset>
              )}
              <CompanionFields
                travellers={l.travellers}
                prefix={`${l.departureId}:`}
                missing={missingCompanions
                  .filter((k) => k.startsWith(`${l.departureId}:`))
                  .map((k) => Number(k.slice(l.departureId.length + 1)))}
              />
            </FormCard>
          ))}

        <FormCard title="Información adicional">
          <Textarea
            label={t("Notas del pedido (opcional)")}
            name="pickupNote"
            rows={3}
            maxLength={500}
            defaultValue={values.pickupNote}
            hint={t("Alergias, movilidad reducida o cualquier cosa que debamos saber.")}
          />
        </FormCard>
      </div>

      <aside className="lg:sticky lg:top-28 lg:self-start">
        <div className="rounded-3xl bg-secondary p-6 ring-1 ring-secondary ring-inset md:p-7">
          <h2 className="text-xl font-semibold tracking-tight text-primary">
            {t("Tu pedido")} ({items.length}{" "}
            {items.length === 1 ? t("excursión") : t("excursiones")})
          </h2>
          <ul className="mt-4 divide-y divide-secondary border-t border-secondary">
            {lines.map((l) => (
              <li key={l.departureId} className="py-3">
                <p className="font-semibold text-primary">{l.title}</p>
                {l.startsAt && (
                  <p className="text-sm text-tertiary first-letter:uppercase">
                    {formatDateLong(l.startsAt, locale)}
                  </p>
                )}
                <p className="text-sm text-tertiary">
                  {l.travellers} × {formatPrice(l.unitCents, locale)} ·{" "}
                  <strong className="text-primary">
                    {formatPrice(l.unitCents * l.travellers, locale)}
                  </strong>
                </p>
                {l.problem && <p className="text-sm text-error-primary">{t(l.problem)}</p>}
              </li>
            ))}
          </ul>
          <Link
            href="/carrito"
            className="mt-1 inline-block text-sm font-semibold text-brand-secondary underline underline-offset-2"
          >
            {t("Modificar carrito")}
          </Link>
          <p
            className="mt-4 flex items-baseline justify-between border-t border-dashed border-primary pt-4"
            aria-live="polite"
          >
            <span className="font-semibold text-primary">{t("Total")}</span>
            <span className="text-display-xs font-semibold text-primary">
              {loading ? "–" : formatPrice(total, locale)}
            </span>
          </p>

          <PaymentOptions provider={provider} methods={methods} />

          <div className="mt-5">
            <Checkbox
              name="terms"
              required
              error={errors.terms ? t(errors.terms) : undefined}
              label={
                <>
                  {t("He leído y acepto las")}{" "}
                  <Link
                    href="/condiciones-de-contratacion"
                    target="_blank"
                    className="font-semibold underline underline-offset-2"
                  >
                    {t("condiciones de contratación")}
                  </Link>{" "}
                  {t("y la")}{" "}
                  <Link
                    href="/politica-de-privacidad"
                    target="_blank"
                    className="font-semibold underline underline-offset-2"
                  >
                    {t("política de privacidad")}
                  </Link>
                  .
                </>
              }
            />
          </div>

          <button
            type="submit"
            disabled={pending || loading || blocked}
            className={buttonClasses({ size: "lg", shape: "pill" }, "mt-5 w-full")}
          >
            {pending ? t("Reservando plazas…") : t("Confirmar y pagar")}
          </button>
          {blocked && (
            <p className="mt-3 text-center text-sm text-error-primary">
              {t("Alguna excursión ya no está disponible.")}{" "}
              <Link href="/carrito" className="font-semibold underline underline-offset-2">
                {t("Revisa el carrito")}
              </Link>
              .
            </p>
          )}
          <p className="mt-3 text-center text-sm text-tertiary">
            {t("Guardamos tus plazas 15 minutos mientras completas el pago.")}
          </p>
        </div>
      </aside>
    </form>
  );
}
