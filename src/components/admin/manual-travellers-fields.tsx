"use client";

import { useState } from "react";
import { Input } from "@/components/admin/fields";
import { PhoneInput } from "@/components/ui/phone-input";

/**
 * Number of travellers plus, from 2 on, a block per extra traveller: name and
 * surname required, phone optional. Each one gets their own ticket.
 */
export function ManualTravellersFields() {
  const [travellers, setTravellers] = useState(1);
  const extra = Math.max(Math.min(travellers, 60) - 1, 0);
  return (
    <>
      <Input
        label="Pasajeros"
        name="travellers"
        type="number"
        min={1}
        max={60}
        value={travellers}
        onChange={(e) => setTravellers(Number(e.target.value) || 1)}
        required
      />
      {extra > 0 && (
        <div className="grid gap-4 md:col-span-2">
          <p className="text-sm text-tertiary">
            Nombre y apellidos de cada acompañante: cada uno recibe su propio billete.
          </p>
          {Array.from({ length: extra }, (_, i) => {
            const n = i + 2;
            return (
              <div
                key={n}
                className="grid gap-3 rounded-xl p-4 ring-1 ring-secondary ring-inset md:grid-cols-2"
              >
                <p className="text-sm font-semibold text-primary md:col-span-2">{`Pasajero ${n}`}</p>
                <Input
                  label="Nombre y apellidos"
                  name={`companionName:${n}`}
                  autoComplete="off"
                  maxLength={120}
                  required
                />
                <PhoneInput
                  label="Teléfono (opcional)"
                  name={`companionPhone:${n}`}
                  autoComplete="off"
                />
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
