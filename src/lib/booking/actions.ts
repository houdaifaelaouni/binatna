"use server";

import { redirect } from "next/navigation";
import { isLocale, localizePath } from "@/lib/i18n/config";

const pendingPath = (form: FormData, id: string) => {
  const raw = String(form.get("locale") ?? "");
  return localizePath(`/reservar/pendiente?id=${id}`, isLocale(raw) ? raw : "es");
};
import { readAttribution } from "@/lib/tracking/attribution-server";
import { createPendingBooking, createPendingCart } from "./create";
import {
  cartCheckoutSchema,
  checkoutSchema,
  fieldErrors,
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
/** Optional name + phone of travellers 2…n (fields companionName:N / companionPhone:N). */
function readCompanions(form: FormData, travellers: number) {
  const get = (k: string, max: number) =>
    String(form.get(k) ?? "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, max);
  return Array.from({ length: Math.max(travellers - 1, 0) }, (_, i) => ({
    name: get(`companionName:${i + 2}`, 120),
    phone: get(`companionPhone:${i + 2}`, 30),
  }));
}

export async function startCheckout(_prev: CheckoutState, form: FormData): Promise<CheckoutState> {
  const parsed = checkoutSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) {
    // A filled honeypot gets the same generic answer as any invalid form.
    return {
      status: "error",
      message: "Revisa los campos marcados.",
      fieldErrors: fieldErrors(parsed.error),
      values: echo(form),
    };
  }
  const input = parsed.data;

  // Every traveller's name and surname is required (owner 2026-12-23); phone is optional.
  const companions = readCompanions(form, input.travellers);
  const missing = companions.flatMap((c, i) => (c.name.length < 2 ? [i + 2] : []));
  if (missing.length) {
    return {
      status: "error",
      message: "Escribe el nombre y apellidos de cada viajero.",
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
  const result = await createPendingCart(items, {
    name,
    email,
    phone,
    pickupNote,
    attribution: await readAttribution(),
  });
  if (!result.ok) {
    return { status: "error", message: result.message, fieldErrors: {}, values };
  }
  redirect(pendingPath(form, result.anchorBookingId));
}
