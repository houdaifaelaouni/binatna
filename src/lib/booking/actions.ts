"use server";

import { redirect } from "next/navigation";
import { isLocale, localizePath } from "@/lib/i18n/config";

const pendingPath = (form: FormData, id: string) => {
  const raw = String(form.get("locale") ?? "");
  // The payment method picked on the checkout is pre-selected on the pay page.
  const method = String(form.get("payMethod") ?? "");
  const metodo = /^[a-z]{1,10}$/.test(method) ? `&metodo=${method}` : "";
  return localizePath(`/reservar/pendiente?id=${id}${metodo}`, isLocale(raw) ? raw : "es");
};
import { readAttribution } from "@/lib/tracking/attribution-server";
import { createPendingBooking, createPendingCart } from "./create";
import {
  cartCheckoutSchema,
  checkoutSchema,
  fieldErrors,
  hasNameAndSurname,
  MAX_TRAVELLERS,
  type CartCheckoutState,
  type CheckoutField,
  type CheckoutState,
} from "./schema";

function echo(form: FormData): Partial<Record<CheckoutField, string>> {
  const keys: CheckoutField[] = [
    "departureId",
    "travellers",
    "name",
    "email",
    "phone",
    "pickupNote",
    "pickupPoint",
  ];
  return Object.fromEntries(keys.map((k) => [k, String(form.get(k) ?? "")]));
}

/**
 * Validates checkout, then hands over to createPendingBooking (server price,
 * atomic seat hold, pending booking). Payment continues on the pending page.
 */
/**
 * Name + phone of travellers 2…n (fields companionName:{prefix}N /
 * companionPhone:{prefix}N; the cart's prefix is "{departureId}:").
 */
function readCompanions(form: FormData, travellers: number, prefix = "") {
  const get = (k: string, max: number) =>
    String(form.get(k) ?? "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, max);
  return Array.from({ length: Math.max(travellers - 1, 0) }, (_, i) => ({
    name: get(`companionName:${prefix}${i + 2}`, 120),
    phone: get(`companionPhone:${prefix}${i + 2}`, 30),
  }));
}

export async function startCheckout(_prev: CheckoutState, form: FormData): Promise<CheckoutState> {
  const parsed = checkoutSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) {
    // A filled honeypot gets the same generic answer as any invalid form.
    // The companions are checked too, so every missing name shows at once.
    const count = Math.min(Math.max(Number(form.get("travellers")) || 1, 1), MAX_TRAVELLERS);
    return {
      status: "error",
      message: "Revisa los campos marcados.",
      fieldErrors: fieldErrors(parsed.error),
      values: echo(form),
      missingCompanions: readCompanions(form, count).flatMap((c, i) =>
        hasNameAndSurname(c.name) ? [] : [i + 2],
      ),
    };
  }
  const input = parsed.data;

  // Every traveller's name and surname is required (owner 2026-12-23); phone is optional.
  const companions = readCompanions(form, input.travellers);
  const missing = companions.flatMap((c, i) => (hasNameAndSurname(c.name) ? [] : [i + 2]));
  if (missing.length) {
    return {
      status: "error",
      message: "Escribe el nombre y apellidos de cada pasajero.",
      fieldErrors: {},
      values: echo(form),
      missingCompanions: missing,
    };
  }

  const result = await createPendingBooking({
    departureId: input.departureId,
    travellers: input.travellers,
    name: input.name,
    email: input.email,
    phone: input.phone,
    pickupNote: input.pickupNote,
    pickupPoint: input.pickupPoint,
    attribution: await readAttribution(),
    companions,
  });
  if (!result.ok) {
    return {
      status: "error",
      message: result.message,
      fieldErrors:
        result.reason === "not_enough_seats"
          ? { travellers: `Quedan ${result.seatsLeft} plazas.` }
          : result.reason === "pickup_required"
            ? { pickupPoint: result.message }
            : {},
      values: echo(form),
    };
  }

  // Unguessable id in the URL (references are sequential).
  redirect(pendingPath(form, result.bookingId));
}

/**
 * Cart checkout: one pending booking per excursion, all held and paid in one
 * payment (createPendingCart is all-or-nothing). Single-line carts are
 * ordinary bookings.
 */
export async function startCartCheckout(
  _prev: CartCheckoutState,
  form: FormData,
): Promise<CartCheckoutState> {
  const values = Object.fromEntries(
    (["name", "email", "phone", "pickupNote"] as CheckoutField[]).map((k) => [
      k,
      String(form.get(k) ?? ""),
    ]),
  );
  const parsed = cartCheckoutSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) {
    const errs = fieldErrors(parsed.error as never);
    return {
      status: "error",
      message:
        parsed.error.issues.find((i) => i.path[0] === "items")?.message ??
        "Revisa los campos marcados.",
      fieldErrors: errs,
      values,
    };
  }
  const { items, name, email, phone, pickupNote } = parsed.data;

  // Each trip: its own boarding point (checked against the trip's list when
  // the booking is created) and every traveller's name and surname.
  const perTrip: Record<
    string,
    { companions: { name: string; phone: string }[]; pickupPoint: string }
  > = {};
  const missingCompanions: string[] = [];
  const missingPickup: string[] = [];
  const counts = new Map<string, number>();
  for (const i of items) counts.set(i.departureId, (counts.get(i.departureId) ?? 0) + i.travellers);
  for (const [departureId, travellers] of counts) {
    const companions = readCompanions(form, travellers, `${departureId}:`);
    companions.forEach((c, i) => {
      if (!hasNameAndSurname(c.name)) missingCompanions.push(`${departureId}:${i + 2}`);
    });
    const pickupPoint = String(form.get(`pickupPoint:${departureId}`) ?? "").trim();
    if (form.get(`pickupRequired:${departureId}`) === "1" && !pickupPoint)
      missingPickup.push(departureId);
    perTrip[departureId] = { companions, pickupPoint };
  }
  if (missingCompanions.length || missingPickup.length) {
    return {
      status: "error",
      message: missingCompanions.length
        ? "Escribe el nombre y apellidos de cada pasajero."
        : "Elige desde dónde subes al autocar.",
      fieldErrors: {},
      values,
      missingCompanions,
      missingPickup,
    };
  }

  const result = await createPendingCart(
    items,
    { name, email, phone, pickupNote, attribution: await readAttribution() },
    perTrip,
  );
  if (!result.ok) {
    return { status: "error", message: result.message, fieldErrors: {}, values };
  }
  redirect(pendingPath(form, result.anchorBookingId));
}
