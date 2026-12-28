"use client";

import { useEffect, useRef, useState } from "react";
import Link from "@/components/i18n/link";
import { AddToCartButton } from "@/components/cart/add-to-cart-button";
import { buttonClasses } from "@/components/ui/button";
import { QuantityStepper } from "@/components/ui/quantity-stepper";
import { cn } from "@/lib/cn";
import { useLocale, useT } from "@/components/i18n/provider";
import { localizePath } from "@/lib/i18n/config";
import { MAX_TRAVELLERS } from "@/lib/booking/schema";
import { dateParts, formatDateLong, formatPrice, formatTime } from "@/lib/tours/format";
import type { Departure } from "@/lib/tours/types";
import { depositDue } from "@/lib/booking/quote";
import { DepositLines } from "./deposit-lines";

/**
 * Departure picker (FR-23/FR-24). A GET form to /reservar, so the choice is
 * carried in the URL and it works without JavaScript; JS only adds the live
 * total. Prices shown here are informative: checkout recomputes them.
 *
 * Slot list with circular day cells and the Opensource UI quantity stepper
 * (MIT, see THIRD_PARTY_NOTICES.md).
 */
export function DeparturePicker({
  departures,
  tour,
  allowCart = true,
}: {
  departures: Departure[];
  /** For the AddToCart ad event. */
  tour?: { slug: string; title: string };
  /** False for trips where the customer picks a boarding point at checkout. */
  allowCart?: boolean;
}) {
  const t = useT();
  const locale = useLocale();
  const open = departures.filter((d) => d.status === "open" && d.seatsLeft > 0);
  const firstOpen = open[0];
  // Owner 2026-12-28: never pick a date for the customer. Only a trip with a
  // single open date starts selected; with two or more, the customer chooses
  // (or the date they clicked elsewhere on the site arrives as ?salida=).
  const [selected, setSelected] = useState(open.length === 1 ? open[0]!.id : "");
  const [missing, setMissing] = useState(false);
  const listRef = useRef<HTMLFieldSetElement>(null);
  const [travellers, setTravellers] = useState(1);
  const current = departures.find((d) => d.id === selected);
  const maxForSelected = Math.min(current?.seatsLeft ?? MAX_TRAVELLERS, MAX_TRAVELLERS);

  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("salida");
    const hit = wanted ? open.find((d) => d.id === wanted) : undefined;
    if (hit) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- the URL is only readable after mount
      setSelected(hit.id);
      setTravellers((n) => Math.min(n, Math.min(hit.seatsLeft, MAX_TRAVELLERS)));
    }
    // Run once on mount: the URL is the only input.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const choose = (d: Departure) => {
    setSelected(d.id);
    setMissing(false);
    setTravellers((n) => Math.min(n, Math.min(d.seatsLeft, MAX_TRAVELLERS)));
  };

  return (
    <form
      action={localizePath("/reservar", locale)}
      method="get"
      className="mt-4"
      onSubmit={(e) => {
        if (current) return;
        e.preventDefault();
        setMissing(true);
        listRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      }}
    >
      <fieldset ref={listRef}>
        <legend className="text-md font-semibold text-primary">{t("Elige fecha")}</legend>
        {open.length > 1 && (
          <p
            className={cn(
              "mt-1 text-sm",
              missing ? "font-semibold text-error-primary" : "text-tertiary",
            )}
            aria-live="polite"
          >
            {missing
              ? t("Elige una fecha para continuar.")
              : t("Hay {n} fechas disponibles. Elige la tuya.", { n: open.length })}
          </p>
        )}
        <ul className="mt-3 space-y-2">
          {departures.map((d) => {
            const soldOut = d.status !== "open" || d.seatsLeft === 0;
            const { day, month } = dateParts(d.startsAt, locale);
            return (
              <li key={d.id}>
                <label
                  className={cn(
                    "group flex items-center gap-3 rounded-xl bg-primary p-2 pe-3 ring-1 transition-shadow ring-inset has-[:checked]:bg-brand-primary_alt has-[:checked]:ring-2 has-[:checked]:ring-brand has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-yellow",
                    soldOut
                      ? "cursor-not-allowed ring-secondary text-quaternary"
                      : "cursor-pointer ring-secondary hover:ring-primary",
                  )}
                >
                  <input
                    type="radio"
                    name="salida"
                    value={d.id}
                    disabled={soldOut}
                    required
                    onInvalid={(e) => {
                      // Our own message replaces the browser bubble.
                      e.preventDefault();
                      setMissing(true);
                    }}
                    checked={selected === d.id}
                    onChange={() => choose(d)}
                    className="sr-only"
                  />
                  <span
                    aria-hidden
                    className={cn(
                      "flex size-12 shrink-0 flex-col items-center justify-center rounded-lg leading-none",
                      soldOut
                        ? "bg-secondary line-through"
                        : "bg-secondary text-primary group-has-[:checked]:bg-brand-solid group-has-[:checked]:text-white",
                    )}
                  >
                    <span className="text-base font-semibold">{day}</span>
                    <span className="text-badge uppercase">{month}</span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-primary first-letter:uppercase">
                      {formatDateLong(d.startsAt, locale)}
                    </span>
                    <span className="text-sm text-tertiary">
                      {t("Salida {time}", { time: formatTime(d.startsAt, locale) })} ·{" "}
                      {formatPrice(d.priceCents, locale)}
                    </span>
                  </span>
                  {soldOut ? (
                    <span className="rounded-full bg-utility-red-50 px-2 py-0.5 text-xs font-medium text-utility-red-700 ring-1 ring-utility-red-200 ring-inset">
                      {t("Completo")}
                    </span>
                  ) : (
                    <span
                      className={cn(
                        "text-caption whitespace-nowrap",
                        d.seatsLeft <= 10 ? "font-semibold text-red-700" : "text-tertiary",
                      )}
                    >
                      {d.seatsLeft <= 10
                        ? t("¡Quedan {n}!", { n: d.seatsLeft })
                        : t("Quedan {n} plazas", { n: d.seatsLeft })}
                    </span>
                  )}
                </label>
              </li>
            );
          })}
        </ul>
      </fieldset>

      {firstOpen ? (
        <>
          <QuantityStepper
            label={t("Pasajeros")}
            name="personas"
            min={1}
            max={maxForSelected}
            value={travellers}
            onChange={setTravellers}
            className="mt-5 border-t border-secondary pt-5"
          />

          {current && (
            <p className="mt-5 flex items-baseline justify-between" aria-live="polite">
              <span className="text-tertiary">{t("Total")}</span>
              <span className="text-display-sm font-semibold">
                {formatPrice(current.priceCents * travellers, locale)}
              </span>
            </p>
          )}
          {current && (
            <DepositLines
              className="mt-2"
              totalCents={current.priceCents * travellers}
              onlineCents={
                depositDue(current.depositCents, current.priceCents, travellers) ??
                current.priceCents * travellers
              }
              locale={locale}
            />
          )}

          <button type="submit" className={buttonClasses({ size: "lg" }, "mt-4 w-full")}>
            {t("Reservar plaza")}
          </button>
          {current && allowCart && (
            <AddToCartButton
              departureId={current.id}
              travellers={travellers}
              item={tour ? { ...tour, priceCents: current.priceCents } : undefined}
            />
          )}
        </>
      ) : (
        <p className="mt-4 text-center">
          <Link href="/ofertas-de-viajes" className="font-semibold underline underline-offset-2">
            {t("Ver otras excursiones")}
          </Link>
        </p>
      )}
    </form>
  );
}
