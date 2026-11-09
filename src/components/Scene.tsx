import type { Trip } from "../data/trips";

// Original flat illustrations, one per kind of trip.
export default function Scene({ scene, className = "" }: { scene: Trip["scene"]; className?: string }) {
  const common = { viewBox: "0 0 400 160", preserveAspectRatio: "xMidYMax slice", className, "aria-hidden": true } as const;
  switch (scene) {
    case "mountain":
      return (
        <svg {...common}>
          <rect width="400" height="160" fill="#E8D9B5" />
          <circle cx="320" cy="44" r="22" fill="#E7A33A" />
          <path d="M0 160 L40 90 L55 100 L70 60 L85 80 L100 40 L115 70 L130 35 L150 75 L170 50 L190 90 L215 65 L240 110 L400 120 L400 160Z" fill="#8C6E4F" />
          <path d="M0 160 L0 130 Q100 110 200 128 T400 118 L400 160Z" fill="#1E4A3E" />
          <rect x="118" y="78" width="26" height="14" fill="#F3F0E7" /><path d="M116 78 L131 68 L146 78Z" fill="#B5482F" />
        </svg>
      );
    case "coast":
      return (
        <svg {...common}>
          <rect width="400" height="160" fill="#CFE1DA" />
          <circle cx="80" cy="40" r="20" fill="#E7A33A" />
          <path d="M240 160 L250 80 Q280 60 320 70 L360 50 L400 60 L400 160Z" fill="#8C6E4F" />
          <path d="M268 70 L268 52 L280 52 L280 70 M300 66 L300 44 L312 44 L312 66" fill="#B9A88A" stroke="#8C6E4F" strokeWidth="2" />
          <rect y="112" width="400" height="48" fill="#1E4A3E" />
          <path d="M0 120 Q20 116 40 120 T80 120 T120 120 T160 120 T200 120 T240 120" stroke="#F3F0E7" strokeWidth="2" fill="none" opacity=".5" />
          <path d="M120 112 L140 112 L136 104 L124 104Z M130 104 L130 86 L142 102Z" fill="#F3F0E7" />
        </svg>
      );
    case "peaks":
      return (
        <svg {...common}>
          <rect width="400" height="160" fill="#DCE3E0" />
          <path d="M0 160 L70 50 L110 100 L170 30 L240 110 L290 60 L400 140 L400 160Z" fill="#4E6B62" />
          <path d="M55 74 L70 50 L84 72 L76 68 L70 74 L62 70Z M156 52 L170 30 L186 54 L176 50 L170 56 L162 50Z M278 78 L290 60 L304 80 L296 76 L290 82Z" fill="#F3F0E7" />
          <path d="M0 160 L0 128 Q120 112 220 130 T400 124 L400 160Z" fill="#1E4A3E" />
          <rect x="300" y="112" width="40" height="16" rx="2" fill="#E7A33A" /><rect x="306" y="102" width="28" height="10" fill="#F3F0E7" />
        </svg>
      );
    case "town":
      return (
        <svg {...common}>
          <rect width="400" height="160" fill="#F0DDBB" />
          <circle cx="330" cy="38" r="18" fill="#E7A33A" />
          <g>
            <rect x="20" y="70" width="40" height="60" fill="#B5482F" />
            <rect x="60" y="56" width="34" height="74" fill="#E7A33A" />
            <rect x="94" y="78" width="38" height="52" fill="#F3F0E7" />
            <rect x="132" y="62" width="30" height="68" fill="#8C6E4F" />
            <rect x="162" y="74" width="44" height="56" fill="#C98F5C" />
            <rect x="230" y="36" width="34" height="94" fill="#B9A88A" /><path d="M226 36 L247 14 L268 36Z" fill="#8C6E4F" />
            <rect x="264" y="70" width="40" height="60" fill="#B5482F" />
          </g>
          <rect y="130" width="400" height="30" fill="#1E4A3E" />
          <path d="M0 145 Q200 132 400 145" stroke="#F3F0E7" strokeWidth="2" fill="none" opacity=".4" />
        </svg>
      );
    case "valley":
      return (
        <svg {...common}>
          <rect width="400" height="160" fill="#D9E4D4" />
          <path d="M0 160 L0 70 L80 20 L160 80 L220 30 L310 90 L400 40 L400 160Z" fill="#5C7A64" />
          <path d="M66 30 L80 20 L94 30 L86 34 L80 28 L72 34Z M208 40 L220 30 L232 40 L224 44 L220 38Z" fill="#F3F0E7" />
          <ellipse cx="200" cy="128" rx="70" ry="10" fill="#7FB0B8" />
          <path d="M0 160 L0 120 Q100 104 200 118 T400 112 L400 160Z" fill="#1E4A3E" opacity=".9" />
          <path d="M40 100 L60 64 L80 100 M330 104 L350 70 L370 104" fill="#153529" />
        </svg>
      );
  }
}

export function HorizonStrip() {
  return (
    <svg viewBox="0 0 1200 90" preserveAspectRatio="none" className="block h-16 w-full sm:h-24" aria-hidden>
      <path d="M0 90 L0 60 L60 40 L110 55 L170 20 L230 50 L300 30 L360 58 L430 45 L470 52 L520 25 L560 10 L600 30 L660 50 L720 35 L790 55 L850 40 L920 60 L980 30 L1050 50 L1120 38 L1200 55 L1200 90Z" fill="#1E4A3E" opacity=".25" />
      <path d="M0 90 L0 72 Q150 58 300 70 T600 66 T900 72 T1200 64 L1200 90Z" fill="#1E4A3E" />
      <g fill="#E7A33A">
        <rect x="380" y="58" width="70" height="18" rx="4" />
        <rect x="388" y="52" width="54" height="8" rx="2" />
        <circle cx="395" cy="77" r="4" fill="#1B211C" /><circle cx="435" cy="77" r="4" fill="#1B211C" />
      </g>
    </svg>
  );
}
