import { areaOnly } from "@/lib/admin/csv";
import { PASSENGER_VIEW } from "@/lib/auth/access";
import { guideListPdf } from "@/lib/admin/guide-list-pdf";
import { loadTripPassengers } from "@/lib/admin/trip-passengers";
import { createClient } from "@/lib/supabase/server";
import { logoBytes } from "@/lib/tickets/pdf";
import { formatDateLong, formatTime } from "@/lib/tours/format";

/** The guide's one-page list for the day of the trip (A4, booking order). */
export async function GET(
  _request: Request,
  ctx: RouteContext<"/admin/exportar/pasajeros/[id]/lista">,
) {
  const denied = await areaOnly(PASSENGER_VIEW);
  if (denied) return denied;
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response("Not found", { status: 404 });

  const trip = await loadTripPassengers(await createClient(), id);
  if (!trip) return new Response("Not found", { status: 404 });
  const { dep, rows } = trip;
  const date = formatDateLong(dep.starts_at);
  const pdf = await guideListPdf({
    tourTitle: dep.tours?.title ?? "Excursión",
    when: `${date.charAt(0).toUpperCase()}${date.slice(1)} · ${formatTime(dep.starts_at)}`,
    rows: rows.map((r) => ({
      name: r.name,
      phone: r.phone,
      mataro: !!r.place?.toLowerCase().startsWith("matar"),
    })),
    logoPng: await logoBytes(),
  });
  const day = dep.starts_at.slice(0, 10);
  return new Response(Buffer.from(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="lista-${dep.tours?.slug ?? "viaje"}-${day}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
