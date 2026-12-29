import { DownloadIcon, FileTextIcon } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PdfDownloadButton } from "@/components/admin/pdf-download-button";
import { PageTitle } from "@/components/admin/ui";
import { telHref } from "@/lib/admin/phone";
import { loadTripPassengers } from "@/lib/admin/trip-passengers";
import { fillTone } from "@/lib/admin/trip-board";
import { PASSENGER_VIEW } from "@/lib/auth/access";
import { requireStaff } from "@/lib/auth/staff";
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
    <span
      className={cn(
        "inline-flex rounded px-1.5 py-0.5 text-[11px] leading-tight font-semibold md:rounded-md md:px-2 md:text-xs",
        style,
      )}
    >
      {place ?? "Sin punto"}
    </span>
  );
}

/** Phone-first passenger list of one trip, numbered in booking order. */
export default async function TripPassengers({ params }: PageProps<"/admin/pasajeros/[id]">) {
  await requireStaff(PASSENGER_VIEW);
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const trip = await loadTripPassengers(await createClient(), id);
  if (!trip) notFound();
  const { dep, rows } = trip;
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
            className="hidden grid-cols-[3rem_minmax(0,1.4fr)_9rem_minmax(0,1.4fr)_7rem_6rem] gap-3 border-b border-secondary bg-secondary px-4 py-2 text-xs font-semibold text-tertiary md:grid"
          >
            <span>Nº</span>
            <span>Nombre y apellidos</span>
            <span>Teléfono</span>
            <span>Email</span>
            <span>Sube en</span>
            <span>Billete</span>
          </li>
          {rows.map((r) => (
            <li
              key={r.n}
              className="grid grid-cols-[1.5rem_minmax(0,1fr)_auto] items-center gap-x-2 border-b border-secondary px-3 py-2 last:border-0 md:grid-cols-[3rem_minmax(0,1.4fr)_9rem_minmax(0,1.4fr)_7rem_6rem] md:gap-3 md:px-4 md:py-3"
            >
              <span className="row-span-2 flex size-6 items-center justify-center self-start rounded-full bg-secondary text-xs font-bold text-secondary tabular-nums md:row-span-1 md:size-8 md:self-center md:text-sm">
                {r.n}
              </span>
              <span className="text-sm leading-tight font-semibold break-words text-primary md:text-base">
                {r.name}
              </span>
              <div className="col-start-3 row-span-2 row-start-1 flex items-center gap-1.5 md:contents">
                <span className="md:order-5">
                  <PlaceBadge place={r.place} />
                </span>
                <span className="md:order-6">
                  <PdfDownloadButton
                    href={r.ticketHref}
                    fallbackName="binatna-billete.pdf"
                    ariaLabel={`Billete PDF de ${r.name}`}
                    className="inline-flex items-center gap-1 rounded-md border border-primary px-1.5 py-1 text-xs font-semibold text-brand-secondary hover:bg-primary_hover md:rounded-lg md:px-2.5 md:py-1.5 md:text-sm"
                  >
                    <FileTextIcon aria-hidden size={13} />
                    PDF
                  </PdfDownloadButton>
                </span>
              </div>
              {(r.phone || r.email) && (
                <div className="col-start-2 flex min-w-0 items-center gap-x-2 text-xs text-tertiary md:contents md:text-sm">
                  <span className="shrink-0 md:order-3">
                    {r.phone ? (
                      <a
                        href={telHref(r.phone)}
                        className="whitespace-nowrap text-secondary hover:underline"
                      >
                        {r.phone}
                      </a>
                    ) : (
                      <span className="hidden text-quaternary md:inline">—</span>
                    )}
                  </span>
                  <span className="min-w-0 truncate md:order-4">
                    {r.email ? (
                      <a href={`mailto:${r.email}`} className="text-secondary hover:underline">
                        {r.email}
                      </a>
                    ) : (
                      <span className="hidden text-quaternary md:inline">—</span>
                    )}
                  </span>
                </div>
              )}
              {!r.phone && !r.email && (
                <>
                  <span className="hidden text-quaternary md:order-3 md:inline">—</span>
                  <span className="hidden text-quaternary md:order-4 md:inline">—</span>
                </>
              )}
            </li>
          ))}
        </ol>
      )}
      {rows.length > 0 && (
        <PdfDownloadButton
          href={`/admin/exportar/pasajeros/${dep.id}/lista`}
          fallbackName="lista-viaje.pdf"
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#5B1FE8] px-4 py-3 text-sm font-semibold text-white hover:bg-[#4A17C4] md:w-auto md:justify-self-start md:px-6"
        >
          <DownloadIcon aria-hidden size={16} />
          Lista completa del viaje (PDF)
        </PdfDownloadButton>
      )}
    </>
  );
}
