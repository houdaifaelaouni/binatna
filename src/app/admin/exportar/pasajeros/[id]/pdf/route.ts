import { areaOnly, stamp } from "@/lib/admin/csv";
import { NO_PICKUP, pickupLabel, pickupList, pickupPlace } from "@/lib/booking/pickup";
import { passengerListPdf, type PassengerRow } from "@/lib/admin/passenger-list-pdf";
import { createClient } from "@/lib/supabase/server";
import { formatDateLong, formatTime } from "@/lib/tours/format";

/** Passenger list of one departure as a PDF table (paid bookings, one row per traveller). */
export async function GET(
  request: Request,
  ctx: RouteContext<"/admin/exportar/pasajeros/[id]/pdf">,
) {
  const denied = await areaOnly("reservas");
  if (denied) return denied;
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response("Not found", { status: 404 });

  const db = await createClient();
  const [{ data: departure }, { data: bookings, error }] = await Promise.all([
    db
      .from("tour_departures")
      .select("starts_at, capacity, pickup_points, tours(title, slug, pickup_points)")
      .eq("id", id)
      .maybeSingle(),
    db
      .from("bookings")
      .select(
        "reference, customer_name, phone, travellers, pickup_point, pickup_note, booking_travellers(name, document_id, position, checked_in_at)",
      )
      .eq("departure_id", id)
      .eq("status", "paid")
      .order("customer_name"),
  ]);
  if (!departure) return new Response("Not found", { status: 404 });
  if (error) return new Response("Error", { status: 500 });

  // Grouped by boarding place; ?punto=Mataró keeps only that stop.
  const placeOf = (b: { pickup_point: string | null }) =>
    b.pickup_point ? pickupPlace(b.pickup_point) : NO_PICKUP;
  const several = pickupList(departure.pickup_points ?? departure.tours.pickup_points).length > 1;
  const punto = new URL(request.url).searchParams.get("punto") ?? "";
  const list = (bookings ?? [])
    .filter((b) => !punto || placeOf(b) === punto)
    .sort((x, y) => placeOf(x).localeCompare(placeOf(y), "es"));

  const rows: PassengerRow[] = list.flatMap((b) => {
    const named = [...b.booking_travellers].sort((x, y) => x.position - y.position);
    // Travellers not named yet still take a seat: one placeholder row each.
    const unnamed = Math.max(b.travellers - named.length, 0);
    const base = {
      phone: b.phone,
      reference: b.reference,
      customer: b.customer_name,
      pickup:
        [b.pickup_point ? pickupLabel(b.pickup_point) : several ? NO_PICKUP : null, b.pickup_note]
          .filter(Boolean)
          .join(" · ") || null,
    };
    return [
      ...named.map((p) => ({
        ...base,
        name: p.name,
        document: p.document_id,
        boarded: !!p.checked_in_at,
      })),
      ...Array.from({ length: unnamed }, (_, i) => ({
        ...base,
        name: named.length === 0 && i === 0 ? b.customer_name : `Acompañante de ${b.customer_name}`,
        document: null,
        boarded: false,
      })),
    ];
  });

  const pdf = await passengerListPdf({
    tourTitle: punto ? `${departure.tours.title} · sube en ${punto}` : departure.tours.title,
    when: `${formatDateLong(departure.starts_at)} · ${formatTime(departure.starts_at)}`,
    capacity: departure.capacity,
    rows,
    generatedAt: new Intl.DateTimeFormat("es-ES", {
      dateStyle: "short",
      timeStyle: "short",
      timeZone: "Europe/Madrid",
    }).format(new Date()),
  });
  const day = departure.starts_at.slice(0, 10);
  return new Response(Buffer.from(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="pasajeros-${departure.tours.slug}-${day}-${stamp()}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
