"use client";

import { LockIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/admin/button";
import { Checkbox, Select } from "@/components/admin/fields";
import {
  AREAS,
  TEAM_TITLES,
  TITLE_PRESETS,
  isTeamTitle,
  type Area,
  type TeamTitle,
} from "@/lib/auth/access";

const OWNER_ONLY_LABELS = ["Pagos (claves de pago)", "Equipo", "Ajustes", "Panel de cifras (CEO)"];

/** Title + area checkboxes. Picking a title re-ticks its preset; then edit freely. */
export function TeamAccessForm({
  action,
  title,
  areas,
}: {
  action: (form: FormData) => void | Promise<void>;
  title: string | null;
  areas: Area[];
}) {
  const [current, setCurrent] = useState<TeamTitle>(isTeamTitle(title) ? title : "personalizado");
  const [ticked, setTicked] = useState<Set<Area>>(new Set(areas));

  const pickTitle = (t: TeamTitle) => {
    setCurrent(t);
    if (t !== "personalizado") setTicked(new Set(TITLE_PRESETS[t]));
  };
  const toggle = (a: Area, on: boolean) =>
    setTicked((prev) => {
      const next = new Set(prev);
      if (on) next.add(a);
      else next.delete(a);
      return next;
    });

  return (
    <form action={action} className="flex flex-col gap-6">
      <div className="max-w-xs">
        <Select
          label="Puesto"
          name="title"
          value={current}
          onChange={(e) => pickTitle(e.target.value as TeamTitle)}
          hint="Marca las secciones típicas del puesto. Luego puedes cambiarlas."
        >
          {TEAM_TITLES.map((t) => (
            <option key={t.key} value={t.key}>
              {t.label}
            </option>
          ))}
        </Select>
      </div>

      <fieldset>
        <legend className="mb-3 text-sm font-semibold text-secondary">
          Secciones que puede ver y usar ({ticked.size})
        </legend>
        <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
          {AREAS.map((a) => (
            <Checkbox
              key={a.key}
              name="areas"
              value={a.key}
              label={a.label}
              hint={a.hint}
              checked={ticked.has(a.key)}
              onChange={(e) => toggle(a.key, e.target.checked)}
            />
          ))}
        </div>
      </fieldset>

      <div className="rounded-xl bg-secondary p-4">
        <p className="flex items-center gap-2 text-sm font-semibold text-secondary">
          <LockIcon aria-hidden size={16} /> Siempre solo propietario
        </p>
        <p className="mt-1 text-sm text-tertiary">{OWNER_ONLY_LABELS.join(" · ")}</p>
      </div>

      <div className="sticky bottom-0 -mx-5 -mb-5 border-t border-secondary bg-primary px-5 py-3 md:static md:m-0 md:border-0 md:p-0">
        <Button type="submit" className="w-full md:w-auto">
          Guardar acceso
        </Button>
      </div>
    </form>
  );
}
