"use client";

import { Check } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { useT } from "@/components/i18n/provider";

const STEPS = ["Carrito", "Datos y pago", "Confirmación"];

/** Title band with the three-step progress, as in the reference checkout. */
export function CheckoutBand({ current = 2 }: { current?: 1 | 2 | 3 }) {
  const t = useT();
  return (
    <header className="border-b border-secondary bg-secondary">
      <div className="container-detail flex flex-col gap-5 py-8 md:flex-row md:items-center md:justify-between md:py-10">
        <h1 className="text-3xl leading-[1.1] font-semibold tracking-[-0.035em] text-primary md:text-[2.5rem]">
          {t("Finalizar compra")}
        </h1>
        <ol aria-label={t("Progreso de la compra")} className="flex items-center gap-3 text-sm">
          {STEPS.map((label, i) => {
            const n = i + 1;
            const done = n < current;
            const active = n === current;
            return (
              <li
                key={label}
                aria-current={active ? "step" : undefined}
                className="flex items-center gap-3"
              >
                <span
                  className={cn(
                    "flex size-7 items-center justify-center rounded-full text-xs font-semibold ring-1 ring-inset",
                    done && "bg-brand-solid text-white ring-transparent",
                    active && "bg-primary-solid text-white ring-transparent",
                    !done && !active && "bg-primary text-tertiary ring-primary",
                  )}
                >
                  {done ? <Check aria-hidden className="size-4" /> : n}
                </span>
                <span
                  className={cn(
                    "hidden sm:inline",
                    active ? "font-semibold text-primary" : "text-tertiary",
                  )}
                >
                  {t(label)}
                </span>
                {n < STEPS.length && (
                  <span
                    aria-hidden
                    className="hidden w-8 border-t border-dashed border-brand-300 sm:block"
                  />
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </header>
  );
}

export function FormCard({ title, children }: { title: string; children: ReactNode }) {
  const t = useT();
  return (
    <section className="rounded-3xl bg-primary p-6 shadow-xs ring-1 ring-secondary ring-inset md:p-8">
      <h2 className="mb-5 text-xl font-semibold tracking-tight text-primary">{t(title)}</h2>
      <div className="space-y-5">{children}</div>
    </section>
  );
}
