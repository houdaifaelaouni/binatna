"use client";

import { useEffect, useState } from "react";

const UNITS = ["días", "horas", "min", "seg"] as const;

function parts(msLeft: number): number[] {
  const total = Math.max(0, Math.floor(msLeft / 1000));
  return [
    Math.floor(total / 86400),
    Math.floor((total % 86400) / 3600),
    Math.floor((total % 3600) / 60),
    total % 60,
  ];
}

/**
 * Countdown to the departure the page advertises, as in the v2 mock. Renders
 * placeholders on the server and fills them after mount, so the static and the
 * client tree always match.
 */
export function Countdown({
  target,
  label = "Cuenta atrás para la salida",
  units = UNITS,
}: {
  target: string;
  label?: string;
  units?: readonly string[];
}) {
  const [left, setLeft] = useState<number[] | null>(null);

  useEffect(() => {
    const at = Date.parse(target);
    if (Number.isNaN(at)) return;
    const tick = () => setLeft(parts(at - Date.now()));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [target]);

  return (
    <div className="mt-6 flex gap-1.5 sm:gap-2.5" aria-label={label}>
      {units.map((unit, i) => (
        <div
          key={unit}
          className="min-w-0 flex-1 rounded-xl bg-white/8 px-1.5 py-2 text-center sm:px-3"
        >
          <b className="block text-[22px] font-bold text-white tabular-nums">
            {left ? String(left[i]).padStart(2, "0") : "00"}
          </b>
          <small className="text-[11px] tracking-[0.08em] text-[#B5C3D7] uppercase">{unit}</small>
        </div>
      ))}
    </div>
  );
}
