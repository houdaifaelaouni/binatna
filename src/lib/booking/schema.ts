import { phoneLooksValid } from "@/lib/phone/countries";
import { z } from "zod";

export const MAX_TRAVELLERS = 20;

/**
 * Name is required, surname optional (owner 2027-01-02): "Saida" alone or
 * "Ana García" both pass. Only an empty name (or one with no letters, or a
 * single letter) fails. Name kept for the callers.
 */
export function hasNameAndSurname(raw: string): boolean {
  const words = raw
    .trim()
    .split(/\s+/)
    .filter((w) => /\p{L}/u.test(w));
  return words.length >= 1 && raw.trim().length >= 2;
}

/**
 * Checkout input (FR-30). Shared by the form (error messages) and the server
 * action (authoritative validation). There is deliberately no price field:
 * the total is always recomputed on the server from the departure.
 */
export const checkoutSchema = z.object({
  departureId: z.uuid({ error: "La salida seleccionada no es válida." }),
  travellers: z.coerce
    .number({ error: "Indica el número de pasajeros." })
    .int("Indica un número entero de pasajeros.")
    .min(1, "Mínimo 1 pasajero.")
    .max(MAX_TRAVELLERS, `Para más de ${MAX_TRAVELLERS} personas, pide un presupuesto de grupo.`),
  name: z.string().trim().max(120).refine(hasNameAndSurname, "Escribe tu nombre y apellidos."),
  email: z.email({ error: "Escribe un email válido." }).trim().max(254),
  phone: z
    .string()
    .trim()
    // "+34 612345678" from the country picker: Spain, Morocco and France must
    // have 9 digits after the code (owner 2026-12-25: always a correct number).
    .refine(phoneLooksValid, "Escribe un teléfono válido, con prefijo si no es español."),
  pickupNote: z.string().trim().max(500, "Máximo 500 caracteres.").optional().default(""),
  /** Boarding point, one of the tour's pickup_points (required when it has any). */
  pickupPoint: z.string().trim().max(300).optional().default(""),
  terms: z.literal("on", { error: "Debes aceptar las condiciones de contratación." }),
  // Honeypot: real people never fill this hidden field.
  company: z.string().max(0).optional().default(""),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;
export type CheckoutField = keyof CheckoutInput;

export type CheckoutState =
  | { status: "idle" }
  | {
      status: "error";
      message: string;
      fieldErrors: Partial<Record<CheckoutField, string>>;
      values: Partial<Record<CheckoutField, string>>;
      /** Traveller numbers (2…n) whose name is missing. */
      missingCompanions?: number[];
    };

/** First error per field, for inline messages. */
export function fieldErrors(
  error: z.ZodError<CheckoutInput>,
): Partial<Record<CheckoutField, string>> {
  const out: Partial<Record<CheckoutField, string>> = {};
  for (const issue of error.issues) {
    const key = issue.path[0] as CheckoutField | undefined;
    if (key && !out[key]) out[key] = issue.message;
  }
  return out;
}

/** Cart checkout: the customer's data once, the lines as JSON (ids and counts only). */
export const MAX_CART_LINES = 6;
export const cartCheckoutSchema = checkoutSchema
  .omit({ departureId: true, travellers: true })
  .extend({
    items: z
      .string()
      .transform((v, ctx) => {
        try {
          return JSON.parse(v) as unknown;
        } catch {
          ctx.addIssue({ code: "custom", message: "El carrito no es válido." });
          return z.NEVER;
        }
      })
      .pipe(
        z
          .array(
            z.object({
              departureId: z.uuid(),
              travellers: z.number().int().min(1).max(MAX_TRAVELLERS),
            }),
          )
          .min(1, "Tu carrito está vacío.")
          .max(MAX_CART_LINES),
      ),
  });

export type CartCheckoutState =
  | { status: "idle" }
  | {
      status: "error";
      message: string;
      fieldErrors: Partial<Record<CheckoutField, string>>;
      values: Partial<Record<CheckoutField, string>>;
      /** "departureId:n" of the travellers (2…n of that trip) whose name is missing. */
      missingCompanions?: string[];
      /** Trips (departure ids) whose boarding point is missing. */
      missingPickup?: string[];
    };
