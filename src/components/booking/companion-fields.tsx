"use client";

import { useState } from "react";
import { useT } from "@/components/i18n/provider";
import { Input } from "@/components/ui/field";
import { PhoneInput } from "@/components/ui/phone-input";
import { hasNameAndSurname } from "@/lib/booking/schema";

/**
 * Travellers 2…n of one trip: name and surname required, phone optional.
 * Fields are `companionName:{prefix}{n}` / `companionPhone:{prefix}{n}`; the
 * cart uses the departure id as prefix so each trip has its own passengers.
 */
export function CompanionFields({
  travellers,
  prefix = "",
  missing = [],
}: {
  travellers: number;
  prefix?: string;
  /** Traveller numbers (2…n) the server said have no valid name. */
  missing?: number[];
}) {
  const t = useT();
  // Kept in state so an error (or a change in the number of travellers) keeps them.
  const [companions, setCompanions] = useState<{ name: string; phone: string }[]>([]);
  const setCompanion = (i: number, key: "name" | "phone", value: string) =>
    setCompanions((prev) => {
      const next = [...prev];
      next[i] = { ...(next[i] ?? { name: "", phone: "" }), [key]: value };
      return next;
    });

  if (travellers < 2) return null;
  return (
    <>
      <p className="text-sm text-tertiary">
        {t(
          "Escribe el nombre y apellidos de cada pasajero: cada uno recibe su propio billete con su nombre.",
        )}
      </p>
      {Array.from({ length: travellers - 1 }, (_, i) => {
        const n = i + 2;
        return (
          <div key={n} className="grid gap-3 rounded-xl p-4 ring-1 ring-secondary ring-inset">
            <p className="text-sm font-semibold text-primary">{t("Pasajero {n}", { n })}</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label={t("Nombre y apellidos")}
                name={`companionName:${prefix}${n}`}
                autoComplete="off"
                required
                maxLength={120}
                error={
                  missing.includes(n) && !hasNameAndSurname(companions[i]?.name ?? "")
                    ? t("Escribe el nombre y apellidos.")
                    : undefined
                }
                value={companions[i]?.name ?? ""}
                onChange={(e) => setCompanion(i, "name", e.target.value)}
              />
              <PhoneInput
                label={t("Teléfono (opcional)")}
                name={`companionPhone:${prefix}${n}`}
                autoComplete="off"
                value={companions[i]?.phone ?? ""}
                onChange={(v) => setCompanion(i, "phone", v)}
              />
            </div>
          </div>
        );
      })}
    </>
  );
}
