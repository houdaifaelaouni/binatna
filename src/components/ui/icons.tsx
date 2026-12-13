import { useId, type SVGProps } from "react";

/*
 * Brand glyphs that lucide-react does not ship. Everything else comes from
 * lucide-react (see docs/ui-rebuild/scrum-plan.md).
 */
type IconProps = SVGProps<SVGSVGElement>;

/**
 * Official WhatsApp app logo (owner's SVG, 2026-12-13): green gradient
 * squircle with the white glyph. Used for every WhatsApp button and link.
 */
export function WhatsAppIcon(props: IconProps) {
  const grad = `wa-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return (
    <svg width={20} height={20} viewBox="0 0 120 120" aria-hidden {...props}>
      <defs>
        <linearGradient id={grad} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#5BF675" />
          <stop offset="100%" stopColor="#25D366" />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="120" height="120" rx="27" fill={`url(#${grad})`} />
      <path
        fill="#FFFFFF"
        d="M60.5 24C40.6 24 24.5 40 24.5 59.8c0 6.3 1.7 12.5 4.8 17.9L24 96.5l19.4-5.1c5.2 2.8 11.1 4.3 17.1 4.3h.1c19.9 0 36-16 36-35.8 0-9.6-3.7-18.6-10.5-25.3C79.3 27.8 70.2 24 60.5 24zm0 65.6h-.1c-5.4 0-10.6-1.4-15.2-4.2l-1.1-.6-11.5 3 3.1-11.2-.7-1.1c-3-4.7-4.5-10.1-4.5-15.7 0-16.4 13.4-29.8 30-29.8 8 0 15.5 3.1 21.2 8.7 5.7 5.6 8.8 13.1 8.8 21.1 0 16.4-13.5 29.8-30 29.8zm16.4-22.3c-.9-.4-5.3-2.6-6.1-2.9-.8-.3-1.4-.4-2 .4-.6.9-2.3 2.9-2.8 3.5-.5.6-1 .7-1.9.2-.9-.4-3.8-1.4-7.2-4.5-2.7-2.4-4.5-5.3-5-6.2-.5-.9-.1-1.4.4-1.8.4-.4.9-1 1.4-1.6.4-.5.6-.9.9-1.5.3-.6.1-1.1-.1-1.6-.2-.4-2-4.8-2.8-6.6-.7-1.8-1.5-1.5-2-.1-.5 0-1.1 0-1.7 0s-1.6.2-2.4 1.1c-.8.9-3.1 3.1-3.1 7.5s3.2 8.6 3.6 9.2c.4.6 6.3 9.6 15.3 13.5 2.1.9 3.8 1.5 5.1 1.9 2.1.7 4.1.6 5.6.4 1.7-.3 5.3-2.2 6.1-4.3.7-2.1.7-3.9.5-4.3-.2-.4-.8-.6-1.7-1.1z"
      />
    </svg>
  );
}
