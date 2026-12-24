import { FileTextIcon, MailIcon, PhoneIcon } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageTitle } from "@/components/admin/ui";
import { displayPhone, telHref } from "@/lib/admin/phone";
import { fillTone } from "@/lib/admin/trip-board";
import { requireStaff } from "@/lib/auth/staff";
import { pickupPlace } from "@/lib/booking/pickup";
import { createClient } from "@/lib/supabase/server";
import { formatDateLong } from "@/lib/tours/format";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Pasajeros" };

const TONES = {
  green: "bg-[#DCFCE7] text-[#166534]",
  orange: "bg-[#FFEDD5] text-[#9A3412]",
  red: "bg-[#FEE2E2] text-[#991B1B]",
};

/** Boarding town badge: Barcelona green, Mataró purple. */
function PlaceBadge({ place }: { place: string | null }) {
  const p = place?.toLowerCase() ?? "";
  const style = p.startsWith("barcelona")
    ? "bg-[#10B981] text-white"
    : p.startsWith("matar")
      ? "bg-[#5B1FE8] text-white"
      : "bg-secondary text-tertiary";
  return (
    <span className={cn("inline-flex rounded-md px-2 py-0.5 text-xs font-semibold", style)}>
      {place ?? "Sin punto"}
    </span>
  );
}

type Row = {
  n: number;
  name: string;
  phone: string | null;
  place: string | null;
  email: string | null;
  ticketHref: string;
};

/** Phone-first passenger list of one trip, numbered in booking order. */
export default async function TripPassengers({ params }: PageProps<"/admin/pasajeros/[id]">) {
  await requireStaff("reservas");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const db = await createClient();
  const [{ data: dep }, { data: bookings }] = await Promise.all([
    db
      .from("tour_departures")
      .select("id, starts_at, capacity, status, tours(title)")
      .eq("id", id)
      .maybeSingle(),
    db
      .from("bookings")
      .select(
        "id, reference, customer_name, email, phone, travellers, pickup_point, created_at, booking_travellers(name, phone, position)",
      )
      .eq("departure_id", id)
      .eq("status", "paid")
      .order("created_at"),
  ]);
  if (!dep) notFound();

  const rows: Row[] = [];
  for (const b of bookings ?? []) {
    const byPos = new Map(b.booking_travellers.map((t) => [t.position, t]));
    const place = b.pickup_point ? pickupPlace(b.pickup_point) : null;
    for (let i = 0; i < b.travellers; i++) {
      const t = byPos.get(i);
      rows.push({
        n: rows.length + 1,
        name:
          t?.name?.trim() || (i === 0 ? b.customer_name : `Viajero ${i + 1} de ${b.customer_name}`),
        phone: displayPhone(t?.phone || (i === 0 ? b.phone : null)),
        place,
        email: i === 0 ? b.email : null,
        ticketHref: `/admin/exportar/ticket/${b.id}?p=${i + 1}&ref=${encodeURIComponent(b.reference)}`,
      });
    }
  }
  const full = dep.status === "sold_out" || rows.length >= dep.capacity;
  const tone = fillTone(rows.length, dep.capacity, full);
  const offline = dep.status === "sold_out" && rows.length === 0;

  return (
    <>
      <PageTitle
        back={{ href: "/admin", label: "Excursiones" }}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <span className="first-letter:uppercase">{formatDateLong(dep.starts_at)}</span>
            <span className={cn("rounded-full px-2.5 py-0.5 text-sm font-bold", TONES[tone])}>
              {offline
                ? "Reservado offline"
                : `${Math.min(rows.length, dep.capacity)}/${dep.capacity}`}
            </span>
            {full && !offline && (
              <span className="text-sm font-semibold text-[#991B1B]">Completo</span>
            )}
          </span>
        }
      >
        {dep.tours?.title ?? "Excursión"}
      </PageTitle>

      {rows.length === 0 ? (
        <p className="rounded-xl border border-secondary bg-primary p-5 text-sm text-tertiary">
          {full
            ? "Reservado offline: las plazas se vendieron fuera del sistema, así que aquí no hay lista."
            : "Todavía no hay pasajeros en esta salida."}
        </p>
      ) : (
        <ol className="overflow-hidden rounded-2xl border border-secondary bg-primary">
          <li
            aria-hidden
            className="hidden grid-cols-[3rem_minmax(0,1.4fr)_9rem_7rem_minmax(0,1.4fr)_6rem] gap-3 border-b border-secondary bg-secondary px-4 py-2 text-xs font-semibold text-tertiary md:grid"
          >
            <span>Nº</span>
            <span>Nombre y apellidos</span>
            <span>Teléfono</span>
            <span>Sube en</span>
            <span>Email</span>
            <span>Billete</span>
          </li>
          {rows.map((r) => (
            <li
              key={r.n}
              className="grid grid-cols-[2.25rem_minmax(0,1fr)] gap-x-3 gap-y-1.5 border-b border-secondary px-4 py-3 last:border-0 md:grid-cols-[3rem_minmax(0,1.4fr)_9rem_7rem_minmax(0,1.4fr)_6rem] md:items-center md:gap-3"
            >
              <span className="row-span-3 flex size-8 items-center justify-center rounded-full bg-secondary text-sm font-bold text-secondary tabular-nums md:row-span-1">
                {r.n}
              </span>
              <span className="font-semibold break-words text-primary">{r.name}</span>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 md:contents">
                <span className="text-sm">
                  {r.phone ? (
                    <a
                      href={telHref(r.phone)}
                      className="inline-flex items-center gap-1.5 whitespace-nowrap text-secondary hover:underline"
                    >
                      <PhoneIcon aria-hidden size={14} className="md:hidden" />
                      {r.phone}
                    </a>
                  ) : (
                    <span className="text-quaternary">—</span>
                  )}
                </span>
                <span>
                  <PlaceBadge place={r.place} />
                </span>
              </div>
              <div className="flex min-w-0 items-center justify-between gap-3 md:contents">
                <span className="min-w-0 text-sm">
                  {r.email ? (
                    <a
                      href={`mailto:${r.email}`}
                      className="inline-flex max-w-full items-center gap-1.5 text-secondary hover:underline"
                    >
                      <MailIcon aria-hidden size={14} className="shrink-0 md:hidden" />
                      <span className="truncate">{r.email}</span>
                    </a>
                  ) : (
                    <span className="hidden text-quaternary md:inline">—</span>
                  )}
                </span>
                <span className="shrink-0">
                  <a
                    href={r.ticketHref}
                    target="_blank"
                    rel="noopener"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-primary px-2.5 py-1.5 text-sm font-semibold text-brand-secondary hover:bg-primary_hover"
                  >
                    <FileTextIcon aria-hidden size={14} />
                    PDF
                  </a>
                </span>
              </div>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
