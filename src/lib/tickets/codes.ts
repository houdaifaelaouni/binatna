import { siteUrl } from "@/lib/seo/site-url";

/**
 * What the e-ticket QR holds: the staff check-in page of that booking. The
 * page needs a staff login, so the (sequential) reference is enough.
 *
 * With `seat` (1-based, the passenger's position + 1) the QR belongs to one
 * passenger and boards only that seat. Without it (tickets issued before
 * 2026-12-22) the QR boards the whole booking, as it always did.
 */
export const checkinUrl = (reference: string, seat?: number) =>
  `${siteUrl()}/admin/billetes/${encodeURIComponent(reference)}${seat ? `?p=${seat}` : ""}`;

export const isReference = (v: string) => /^BN-\d{4}-\d{3,8}$/.test(v);

/** A seat number from a `?p=` value: a whole number from 1 to 999, else null. */
export function parseSeat(value: string | null | undefined): number | null {
  if (!value || !/^\d{1,3}$/.test(value)) return null;
  const n = Number(value);
  return n >= 1 ? n : null;
}
