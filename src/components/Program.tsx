import { useEffect, useRef } from "react";
import type { ProgramStep } from "../data/trips";

// Small line icons for each step of the day.
const ICONS: Record<ProgramStep["icon"], JSX.Element> = {
  bus: <path d="M5 16V6a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v10M5 11h14M7 19v2M17 19v2M5 16h14v3H5zM8 14h.01M16 14h.01" />,
  snow: <path d="M12 2v20M4.9 6.5l14.2 11M19.1 6.5 4.9 17.5M9 4l3 2 3-2M9 20l3-2 3 2" />,
  city: <path d="M3 21h18M5 21V9l5-3v15M10 21V4l9 4v13M13 10h3M13 13h3M13 16h3M7 12h1M7 15h1" />,
  guide: <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0M18 4l2-2" />,
  market: <path d="M12 2 4 12h4l-3 5h14l-3-5h4zM12 17v5M9 22h6" />,
  home: <path d="M3 11 12 3l9 8M5 9v12h14V9M10 21v-6h4v6" />,
};

export function StepIcon({ icon, className = "h-5 w-5" }: { icon: ProgramStep["icon"]; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      {ICONS[icon]}
    </svg>
  );
}

/** Adds the "in" class to every .reveal child as it scrolls into view. */
export function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const items = root.querySelectorAll<HTMLElement>(".reveal");
    if (!("IntersectionObserver" in window)) { items.forEach((el) => el.classList.add("in")); return; }
    const io = new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.15 });
    items.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return ref;
}

/** The route as a strip: Barcelona → stops → Barcelona, with a coach driving along it. */
export function RouteStrip({ stops }: { stops: string[] }) {
  return (
    <div className="route rounded-xl bg-pine-deep px-5 pb-5 pt-6 text-paper" aria-label={`Ruta: ${stops.join(" → ")}`}>
      <div className="relative">
        <div className="route-line" aria-hidden />
        <div className="route-bus" aria-hidden><StepIcon icon="bus" className="h-6 w-6" /></div>
        <ol className="relative flex justify-between">
          {stops.map((s, i) => (
            <li key={i} className="flex w-0 flex-1 flex-col items-center text-center first:items-start first:text-left last:items-end last:text-right">
              <span className="h-3.5 w-3.5 rounded-full border-2 border-amber bg-pine-deep" />
              <span className="mt-2 font-display text-sm font-semibold uppercase leading-tight tracking-wide sm:text-base">{s}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/** The full day's program as a vertical timeline that animates in. */
export default function Program({ steps }: { steps: ProgramStep[] }) {
  const ref = useReveal<HTMLOListElement>();
  return (
    <ol ref={ref} className="relative ml-5 mt-6 space-y-5 border-l-2 border-dashed border-pine/30 pl-8">
      {steps.map((s, i) => (
        <li key={s.time + s.title} className="reveal relative" style={{ transitionDelay: `${i * 90}ms` }}>
          <span className="absolute -left-[3.05rem] top-0 flex h-10 w-10 items-center justify-center rounded-full bg-amber text-ink shadow-md ring-4 ring-paper">
            <StepIcon icon={s.icon} />
          </span>
          <p className="font-mono text-sm font-semibold text-pine">{s.time}</p>
          <h3 className="text-2xl font-bold uppercase">{s.title}</h3>
          <p className="text-ink-soft">{s.detail}</p>
        </li>
      ))}
    </ol>
  );
}

/** Compact program for inside the booking form. */
export function ProgramMini({ steps }: { steps: ProgramStep[] }) {
  return (
    <details className="group mt-5 rounded-lg border-2 border-line bg-paper/60 p-3 text-sm" open>
      <summary className="flex cursor-pointer list-none items-center justify-between font-display text-base font-semibold uppercase tracking-wide">
        Programa del día
        <span className="transition-transform group-open:rotate-180" aria-hidden>▾</span>
      </summary>
      <ul className="mt-2 space-y-1.5">
        {steps.map((s) => (
          <li key={s.time + s.title} className="flex items-center gap-2">
            <span className="text-pine"><StepIcon icon={s.icon} className="h-4 w-4" /></span>
            <span className="w-11 font-mono text-xs text-ink-soft">{s.time}</span>
            <span className="font-medium">{s.title}</span>
          </li>
        ))}
      </ul>
    </details>
  );
}
