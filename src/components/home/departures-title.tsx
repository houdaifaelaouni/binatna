"use client";

import { Montserrat } from "next/font/google";
import { Fragment, useEffect, useRef, useState } from "react";

/*
 * Header of the home "Próximas salidas" section (owner design v3, 2026-12-06):
 * gold-lined eyebrow, Montserrat 700 title with the acute accent in gold, and
 * a curved Barcelona -> Tus destinos route with a bus.
 *
 * The animation is 100 % scroll-linked (no timers): progress p goes 0 -> 1
 * while the header travels up the viewport, and back when scrolling up.
 * The title is fully in at p = 0.5; the bus follows the curve, turns with it
 * and leaves a gold trail; at p = 1 the "Tus destinos" dot lights up.
 * With prefers-reduced-motion (or without JS) everything shows in its final
 * state. Montserrat is loaded only here.
 */
const montserrat = Montserrat({ subsets: ["latin"], display: "swap" });

// Binatna palette (owner, 2026-12-09): navy text, mint accents, lilac trail.
const NAVY = "#0F172A";
const GOLD = "#10B981";
const TRAIL = "#5B1FE8";

// Route curve in a 600 x 130 box: low on the left (Barcelona), up to the right.
const ROUTE = "M24 100 C 130 104, 170 30, 290 58 S 470 112, 576 34";
const START = { x: 24, y: 100 };
const END = { x: 576, y: 34 };

const clamp = (n: number) => Math.min(1, Math.max(0, n));

export function DeparturesTitle({
  id,
  title,
  eyebrow,
  from,
  to,
}: {
  id: string;
  title: string;
  eyebrow: string;
  from: string;
  /** One label, or the destinations to cycle through (read from the trips). */
  to: string | string[];
}) {
  const names = Array.isArray(to) ? to.filter(Boolean) : [to];
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (names.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setShown((i) => (i + 1) % names.length), 2600);
    return () => window.clearInterval(id);
  }, [names.length]);
  const rootRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<SVGPathElement>(null);
  const trailRef = useRef<SVGPathElement>(null);
  const busRef = useRef<SVGGElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const track = trackRef.current;
    const trail = trailRef.current;
    const bus = busRef.current;
    if (!root || !track || !trail || !bus) return;

    const length = track.getTotalLength();
    trail.style.strokeDasharray = `${length}`;

    const paint = (p: number) => {
      const title = clamp(p * 2);
      root.style.setProperty("--tc-title", title.toFixed(4));
      root.dataset.arrived = p >= 0.995 ? "1" : "0";
      trail.style.strokeDashoffset = `${length * (1 - p)}`;
      // The bus parks just before the end dot so the dot stays visible.
      const at = Math.max(0.5, (length - 40) * p);
      const a = track.getPointAtLength(at - 0.5);
      const b = track.getPointAtLength(at + 0.5);
      const pt = track.getPointAtLength(at);
      const angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
      bus.setAttribute("transform", `translate(${pt.x} ${pt.y}) rotate(${angle})`);
    };

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;

    const measure = () => {
      frame = 0;
      const rect = root.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      // Starts when the header's top is 90 % down the screen, ends when it
      // reaches 30 % from the top.
      const p = clamp((vh * 0.9 - rect.top) / (vh * 0.6));
      paint(p);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };

    const setup = () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      if (reduce.matches) {
        root.dataset.motion = "off";
        paint(1);
        return;
      }
      root.dataset.motion = "on";
      measure();
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onScroll);
    };

    setup();
    reduce.addEventListener("change", setup);
    return () => {
      reduce.removeEventListener("change", setup);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div
      ref={rootRef}
      className={`${montserrat.className} tc-next mx-auto mb-6 max-w-3xl text-center md:mb-8`}
      style={{ color: NAVY }}
    >
      <div>
        <p className="tc-mask text-xs font-semibold tracking-[0.28em] uppercase md:text-sm">
          <span className="tc-rise flex items-center justify-center gap-3">
            <span
              aria-hidden
              className="h-0.5 w-10 rounded-full md:w-14"
              style={{ background: GOLD }}
            />
            {eyebrow}
            <span
              aria-hidden
              className="h-0.5 w-10 rounded-full md:w-14"
              style={{ background: GOLD }}
            />
          </span>
        </p>
        <h2
          id={id}
          aria-label={title}
          className="tc-mask mt-2 scroll-mt-24 text-[2rem] leading-tight font-bold tracking-[0.02em] uppercase sm:text-[2.5rem] md:text-5xl"
        >
          <span className="tc-rise block">
            <GoldAccents text={title.toLocaleUpperCase()} />
          </span>
        </h2>
      </div>

      <div className="relative mx-auto mt-3 w-full max-w-2xl md:mt-4">
        <svg
          aria-hidden
          viewBox="0 0 600 130"
          className="block h-auto w-full overflow-visible"
          fill="none"
          strokeLinecap="round"
        >
          <path
            ref={trackRef}
            d={ROUTE}
            stroke={NAVY}
            strokeOpacity="0.22"
            strokeWidth="3"
            strokeDasharray="2 9"
          />
          <path ref={trailRef} d={ROUTE} stroke={TRAIL} strokeWidth="4.5" />
          {/* Barcelona */}
          <circle cx={START.x} cy={START.y} r="9" fill="#fff" stroke={NAVY} strokeWidth="3" />
          <circle cx={START.x} cy={START.y} r="3.5" fill={NAVY} />
          {/* Tus destinos: lights up on arrival */}
          <circle cx={END.x} cy={END.y} r="18" fill={GOLD} className="tc-next-glow" />
          <circle
            cx={END.x}
            cy={END.y}
            r="9"
            fill="#fff"
            stroke={NAVY}
            strokeWidth="3"
            className="tc-next-end"
          />
          <circle cx={END.x} cy={END.y} r="3.5" fill={NAVY} />
          {/* bus, drawn centred on the path and facing right */}
          <g ref={busRef} transform={`translate(${END.x - 33} ${END.y + 20}) rotate(-35)`}>
            <g transform="translate(-21 -24)">
              <rect x="0" y="0" width="42" height="22" rx="6" fill={NAVY} />
              <rect x="35" y="4" width="5" height="9" rx="1.5" fill="#fff" />
              <rect x="4" y="4" width="8" height="7" rx="1.5" fill="#fff" />
              <rect x="14" y="4" width="8" height="7" rx="1.5" fill="#fff" />
              <rect x="24" y="4" width="8" height="7" rx="1.5" fill="#fff" />
              <rect x="0" y="14" width="42" height="2.5" fill={GOLD} />
              <circle cx="10" cy="22" r="4" fill="#fff" stroke={NAVY} strokeWidth="2.5" />
              <circle cx="32" cy="22" r="4" fill="#fff" stroke={NAVY} strokeWidth="2.5" />
            </g>
          </g>
        </svg>
        <div className="mt-1 flex justify-between text-[0.7rem] font-semibold tracking-[0.14em] uppercase md:text-xs">
          <span>{from}</span>
          <span key={shown} className="tc-dest">
            {names[shown % names.length]}
          </span>
        </div>
      </div>

      <style>{`
        .tc-next { --tc-title: 1; }
        /* The title rises out of a mask (no fading, so contrast never drops). */
        .tc-mask { display: block; overflow: hidden; padding-top: .2em; }
        .tc-rise {
          transform: translateY(calc((1 - var(--tc-title)) * 110%));
          will-change: transform;
        }
        .tc-dest { animation: tc-dest-in .45s ease both; }
        @keyframes tc-dest-in { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }
        .tc-next-glow { opacity: .35; transition: opacity .3s ease; }
        .tc-next-end { fill: ${GOLD}; transition: fill .3s ease; }
        .tc-next[data-arrived="0"] .tc-next-glow { opacity: 0; }
        .tc-next[data-arrived="0"] .tc-next-end { fill: #fff; }
        @media (prefers-reduced-motion: reduce) {
          .tc-rise { transform: none; }
          .tc-next-glow, .tc-next-end { transition: none; }
          .tc-dest { animation: none; }
        }
      `}</style>
    </div>
  );
}

/** Renders the text with every acute accent (Ó, É…) painted gold. */
function GoldAccents({ text }: { text: string }) {
  const parts = text.normalize("NFD").split(/([A-Z]́)/);
  return (
    <span aria-hidden>
      {parts.map((part, i) =>
        /^[A-Z]́$/.test(part) ? (
          <span key={i} className="relative inline-block">
            {part[0]}
            <span
              className="absolute start-[60%] rounded-full"
              style={{
                top: "-0.05em",
                width: "0.13em",
                height: "0.3em",
                background: GOLD,
                transform: "translateX(-20%) rotate(40deg)",
              }}
            />
          </span>
        ) : (
          <Fragment key={i}>{part.normalize("NFC")}</Fragment>
        ),
      )}
    </span>
  );
}
