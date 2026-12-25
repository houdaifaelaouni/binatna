import { csvResponse, ownerOnly, stamp, toCsv } from "@/lib/admin/csv";
import { NO_PICKUP, pickupLabel, pickupPlace } from "@/lib/booking/pickup";
import { createClient } from "@/lib/supabase/server";

/** Passenger list of one departure: paid bookings only, one row per traveller once named. */
export async function GET(request: Request, ctx: RouteContext<"/admin/exportar/pasajeros/[id]">) {
  const denied = await ownerOnly();
  if (denied) return denied;
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response("Not found", { status: 404 });

  const db = await createClient();
  const { data, error } = await db
    .from("bookings")
    .select(
      "reference, customer_name, email, phone, travellers, pickup_point, pickup_note, notes, booking_travellers(name, document_id, phone, position)",
    )
    .eq("departure_id", id)
    .eq("status", "paid")
    .order("customer_name");
  if (error) return new Response("Error", { status: 500 });
  // Grouped by boarding place; ?punto=Mataró keeps only that stop.
  const placeOf = (b: { pickup_point: string | null }) =>
    b.pickup_point ? pickupPlace(b.pickup_point) : NO_PICKUP;
  const punto = new URL(request.url).searchParams.get("punto") ?? "";
  const rows = (data ?? [])
    .filter((b) => !punto || placeOf(b) === punto)
    .sort((x, y) => placeOf(x).localeCompare(placeOf(y), "es"));

  return csvResponse(
    `pasajeros-${stamp()}.csv`,
    toCsv(
      [
        "Referencia",
        "Pasajero",
        "Documento",
        "Cliente",
        "Email",
        "Teléfono",
        "Teléfono del pasajero",
        "Personas",
        "Sube en",
        "Punto de recogida",
        "Notas",
      ],
      rows.flatMap((b) => {
        const named = [...b.booking_travellers].sort((x, y) => x.position - y.position);
        const people = named.length ? named : [{ name: "", document_id: null, phone: null }];
        return people.map((p) => [
          b.reference,
          p.name,
          p.document_id,
          b.customer_name,
          b.email,
          b.phone,
          p.phone,
          b.travellers,
          placeOf(b),
          [b.pickup_point && pickupLabel(b.pickup_point), b.pickup_note]
            .filter(Boolean)
            .join(" · "),
          b.notes,
        ]);
      }),
    ),
  );
}
