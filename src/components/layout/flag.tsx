import type { Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/cn";

/**
 * Small inline SVG flags for the language switcher. Emoji flags do not render
 * on Windows (they show "MA", "ES"…), so the Morocco flag and the others are
 * drawn here as SVG and look the same on every device.
 */
export function Flag({ locale, className }: { locale: Locale; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 16"
      aria-hidden
      className={cn(
        "inline-block h-4 w-6 shrink-0 rounded-[2px] align-middle ring-1 ring-black/10 ring-inset",
        className,
      )}
    >
      {locale === "es" ? (
        <>
          <rect width="24" height="16" fill="#AA151B" />
          <rect y="4" width="24" height="8" fill="#F1BF00" />
          <rect x="5" y="6" width="3.4" height="4" rx="0.6" fill="#AA151B" />
        </>
      ) : null}
      {locale === "ar" ? (
        <>
          <rect width="24" height="16" fill="#C1272D" />
          {/* Green five-pointed star of the Moroccan flag. */}
          <path
            d="M12 3.7 13.05 7.05 16.55 7.05 13.72 9.15 14.78 12.5 12 10.45 9.22 12.5 10.28 9.15 7.45 7.05 10.95 7.05 Z"
            fill="none"
            stroke="#006233"
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
        </>
      ) : null}
      {locale === "arb" ? (
        <>
          {/* Saudi flag, simplified: green field, white script line and sword. */}
          <rect width="24" height="16" fill="#006C35" />
          <path
            d="M6.5 6.2c1 .8 2 .1 3-.5s2 .3 3 .1 2-.9 3-.3 1.5.4 2 .1"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="0.9"
            strokeLinecap="round"
          />
          <path d="M6.5 10.6H17" stroke="#FFFFFF" strokeWidth="0.8" strokeLinecap="round" />
          <path d="M16.6 9.9v1.4" stroke="#FFFFFF" strokeWidth="0.8" strokeLinecap="round" />
        </>
      ) : null}
      {locale === "fr" ? (
        <>
          <rect width="8" height="16" fill="#0055A4" />
          <rect x="8" width="8" height="16" fill="#FFFFFF" />
          <rect x="16" width="8" height="16" fill="#EF4135" />
        </>
      ) : null}
      {locale === "en" ? (
        <>
          <rect width="24" height="16" fill="#012169" />
          <path d="M0 0 24 16 M24 0 0 16" stroke="#FFFFFF" strokeWidth="3.2" />
          <path d="M0 0 24 16 M24 0 0 16" stroke="#C8102E" strokeWidth="1.2" />
          <path d="M12 0 V16 M0 8 H24" stroke="#FFFFFF" strokeWidth="5" />
          <path d="M12 0 V16 M0 8 H24" stroke="#C8102E" strokeWidth="3" />
        </>
      ) : null}
    </svg>
  );
}
