/** Country codes we show apart from the number (longest first when matching). */
const CODES = ["212", "213", "216", "351", "33", "34", "39", "44", "49", "32", "31", "1"];

/**
 * Phone for the passenger list, with its country code in front:
 * - a code the customer typed (+212…, 00212…) is kept: "+212 612345678";
 * - a Spanish 9-digit number (6/7/8/9…) gets +34: "+34 612 345 678";
 * - anything else without a code is shown as typed (user, 24/12/2026).
 */
export function displayPhone(raw: string | null | undefined): string | null {
  const typed = raw?.trim();
  if (!typed) return null;
  const digits = typed.replace(/\D/g, "");
  const intl = typed.startsWith("+") ? digits : digits.startsWith("00") ? digits.slice(2) : null;
  if (intl) {
    const code = CODES.find((c) => intl.startsWith(c) && intl.length - c.length >= 6);
    if (!code) return `+${intl}`;
    const rest = intl.slice(code.length);
    return code === "34" && rest.length === 9 ? `+34 ${spanish(rest)}` : `+${code} ${rest}`;
  }
  if (/^[6789]\d{8}$/.test(digits)) return `+34 ${spanish(digits)}`;
  return typed;
}

const spanish = (n: string) => `${n.slice(0, 3)} ${n.slice(3, 6)} ${n.slice(6)}`;

/** tel: link target (digits and a leading +). */
export const telHref = (shown: string) => `tel:${shown.replace(/[^\d+]/g, "")}`;
