import type { Metadata } from "next";
import Link from "next/link";
import { DeparturesEditor } from "@/components/admin/departures-editor";
import { Flash } from "@/components/admin/flash";
import { EmptyState, PageTitle, Panel, TourStatus } from "@/components/admin/ui";
import { allows } from "@/lib/auth/access";
import { requireStaff } from "@/lib/auth/staff";
import { createClient } from "@/lib/supabase/server";

/** Departures from the last 60 days on (past ones show under "Salidas pasadas"). */
function sinceIso() {
  return new Date(Date.now() - 60 * 864e5).toISOString();
}

export const metadata: Metadata = { title: "Salidas" };

/** "salidas" area: every trip's departures (dates, seats, prices) in one place. */
export default async function DeparturesPage({ searchParams }: PageProps<"/admin/salidas">) {
  const staff = await requireStaff("salidas");
  const { ok, error } = await searchParams;
  const db = await createClient();
  const since = sinceIso();
  const [{ data: tours }, { data: departures }] = await Promise.all([
    db
      .from("tours")
      .select("id, title, status, price_from_cents")
      .neq("status", "archived")
      .order("title"),
    db
      .from("tour_departures")
      .select(
        "id, tour_id, starts_at, ends_at, capacity, seats_taken, price_cents, deposit_cents, status",
      )
      .gte("starts_at", since)
      .order("starts_at", { ascending: false })
      .limit(500),
  ]);
  const canSeePassengers = allows(staff, "reservas");
  const canEditTrip = allows(staff, "excursiones");

  return (
    <>
      <PageTitle description="Crea, cambia o cancela salidas: fechas, plazas y precios.">
        Salidas
      </PageTitle>
      <Flash ok={ok} error={error} />
      {(tours ?? []).length === 0 ? (
        <EmptyState illustration="calendar" title="No hay excursiones">
          Crea primero una excursión.
        </EmptyState>
      ) : (
        <div className="grid gap-6">
          {(tours ?? []).map((t) => (
            <Panel
              key={t.id}
              id={`viaje-${t.id}`}
              className="scroll-mt-24"
              title={t.title}
              description={<TourStatus status={t.status} />}
              actions={
                canEditTrip ? (
                  <Link
                    href={`/admin/excursiones/${t.id}`}
                    className="text-sm font-semibold text-brand-secondary hover:underline"
                  >
                    Ver excursión
                  </Link>
                ) : undefined
              }
            >
              <DeparturesEditor
                tour={{ id: t.id, price_from_cents: t.price_from_cents }}
                departures={(departures ?? []).filter((d) => d.tour_id === t.id)}
                canManage
                canSeePassengers={canSeePassengers}
                back="salidas"
              />
            </Panel>
          ))}
        </div>
      )}
    </>
  );
}
