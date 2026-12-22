"use client";

import { useState } from "react";
import { Select } from "@/components/admin/fields";

export type DepartureOption = {
  id: string;
  label: string;
  points: { value: string; label: string }[];
};

/**
 * Departure select plus, for trips with several boarding points, the point
 * the customer gets on at. The booking is refused without one (same rule as
 * the website), so the field appears as soon as such a departure is chosen.
 */
export function DeparturePickupFields({ departures }: { departures: DepartureOption[] }) {
  const [departureId, setDepartureId] = useState("");
  const points = departures.find((d) => d.id === departureId)?.points ?? [];
  return (
    <>
      <Select
        label="Salida"
        name="departureId"
        required
        className="md:col-span-2"
        value={departureId}
        onChange={(e) => setDepartureId(e.target.value)}
      >
        <option value="" disabled>
          Elige una salida
        </option>
        {departures.map((d) => (
          <option key={d.id} value={d.id}>
            {d.label}
          </option>
        ))}
      </Select>
      {points.length > 1 && (
        <Select
          key={departureId}
          label="Punto de subida"
          name="pickupPoint"
          required
          className="md:col-span-2"
          defaultValue=""
        >
          <option value="" disabled>
            Elige desde dónde sube
          </option>
          {points.map((p) => (
            <option key={p.value} value={p.value}>
              {p.label}
            </option>
          ))}
        </Select>
      )}
    </>
  );
}
