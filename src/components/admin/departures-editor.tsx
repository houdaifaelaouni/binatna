import { CalendarPlus, Pencil } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/admin/button";
import { Checkbox, Input, Select } from "@/components/admin/fields";
import { DepartureStatus, EmptyState, Table, td, th } from "@/components/admin/ui";
import { isoToMadrid } from "@/lib/admin/time";
import { cancelDepartureAction, createDeparture, updateDeparture } from "@/lib/admin/tour-actions";
import { dateParts, formatDateShort } from "@/lib/tours/format";

export type EditorDeparture = {
  id: string;
  starts_at: string;
  ends_at: string | null;
  capacity: number;
  seats_taken: number;
  price_cents: number;
  deposit_cents: number | null;
  status: "open" | "sold_out" | "cancelled";
};

const euros = (cents: number | null) =>
  cents == null ? "" : String(cents / 100).replace(".", ",");

/**
 * Departures of one trip: list, edit, cancel and add. Shared by the trip
 * page (Excursiones) and the Salidas page. `canManage` = "salidas" area,
 * `canSeePassengers` = "reservas" area.
 */
export function DeparturesEditor({
  tour,
  departures,
  canManage,
  canSeePassengers,
  back,
}: {
  tour: { id: string; price_from_cents: number | null };
  departures: EditorDeparture[];
  canManage: boolean;
  canSeePassengers: boolean;
  /** "salidas" sends the forms back to the Salidas page. */
  back?: "salidas";
}) {
  const now = new Date().toISOString();
  const upcoming = departures.filter((d) => d.starts_at > now).reverse();
  const past = departures.filter((d) => d.starts_at <= now).slice(0, 5);
  return (
    <>
      {upcoming.length === 0 ? (
        <EmptyState illustration="calendar" title="Sin salidas futuras">
          <span className="text-error-primary">
            No hay salidas futuras: la excursión no se puede reservar.
          </span>
        </EmptyState>
      ) : (
        <ul className="-mx-5 -mt-5 divide-y divide-secondary">
          {upcoming.map((d) => {
            const start = isoToMadrid(d.starts_at);
            const end = d.ends_at ? isoToMadrid(d.ends_at).time : "";
            const cancelled = d.status === "cancelled";
            const { day, month } = dateParts(d.starts_at);
            const pct = d.capacity ? Math.min(100, (d.seats_taken / d.capacity) * 100) : 0;
            return (
              <li key={d.id} className="px-5 py-4">
                <div className="flex items-center gap-4">
                  <span
                    aria-hidden
                    className={
                      cancelled
                        ? "flex size-14 shrink-0 flex-col items-center justify-center rounded-full border border-secondary text-tertiary"
                        : "flex size-14 shrink-0 flex-col items-center justify-center rounded-full border border-fg-primary"
                    }
                  >
                    <span className="text-base leading-none font-semibold">{day}</span>
                    <span className="text-xs leading-tight uppercase">{month}</span>
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <strong className="text-sm first-letter:uppercase">
                        {formatDateShort(d.starts_at)}
                      </strong>
                      <DepartureStatus status={d.status} />
                    </div>
                    <p className="mt-0.5 text-sm text-tertiary">
                      {start.time}
                      {end && `–${end}`} · {euros(d.price_cents)} € · {d.seats_taken} de{" "}
                      {d.capacity} plazas ocupadas o retenidas
                    </p>
                    <div
                      aria-hidden
                      className="mt-2 h-1.5 max-w-60 overflow-hidden rounded-full bg-secondary"
                    >
                      <div
                        className="h-full rounded-full bg-brand-solid"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    {canSeePassengers && d.seats_taken > 0 && (
                      <span className="mt-2 flex flex-wrap gap-x-4 text-sm font-semibold text-brand-secondary">
                        <Link href={`/admin/salidas/${d.id}`} className="hover:underline">
                          Ver pasajeros
                        </Link>
                        <a
                          href={`/admin/exportar/pasajeros/${d.id}/pdf`}
                          className="hover:underline"
                        >
                          Lista en PDF
                        </a>
                      </span>
                    )}
                  </div>
                </div>
                {canManage && !cancelled && (
                  <details className="group mt-3 sm:ml-18">
                    <summary className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg text-sm font-semibold text-brand-secondary hover:underline">
                      <Pencil aria-hidden size={14} />
                      Editar salida
                    </summary>
                    <form
                      action={updateDeparture.bind(null, tour.id, d.id)}
                      className="mt-3 grid grid-cols-2 items-end gap-3 md:grid-cols-3"
                    >
                      {back && <input type="hidden" name="back" value={back} />}
                      <Input
                        label="Fecha"
                        name="date"
                        type="date"
                        defaultValue={start.date}
                        required
                      />
                      <Input
                        label="Salida"
                        name="start"
                        type="time"
                        defaultValue={start.time}
                        required
                      />
                      <Input label="Regreso" name="end" type="time" defaultValue={end} />
                      <Input
                        label="Plazas"
                        name="capacity"
                        type="number"
                        min={d.seats_taken || 1}
                        defaultValue={d.capacity}
                        required
                      />
                      <Input
                        label="Precio €"
                        name="price"
                        inputMode="decimal"
                        defaultValue={euros(d.price_cents)}
                        required
                      />
                      <Input
                        label="Señal online €"
                        name="deposit"
                        inputMode="decimal"
                        defaultValue={d.deposit_cents ? euros(d.deposit_cents) : ""}
                        hint="Por persona. El resto se paga en efectivo el día del viaje. Vacío = todo online."
                      />
                      <Select
                        label="Venta"
                        name="status"
                        defaultValue={d.status === "sold_out" ? "sold_out" : "open"}
                      >
                        <option value="open">Abierta</option>
                        <option value="sold_out">Cerrada</option>
                      </Select>
                      <Button type="submit" className="col-span-2 md:col-span-1">
                        Guardar
                      </Button>
                    </form>
                    <details className="mt-4 text-sm">
                      <summary className="cursor-pointer text-error-primary">
                        Cancelar esta salida…
                      </summary>
                      <form
                        action={cancelDepartureAction.bind(null, tour.id, d.id)}
                        className="mt-2 flex flex-col gap-3 rounded-lg bg-error-primary p-4"
                      >
                        {back && <input type="hidden" name="back" value={back} />}
                        <Checkbox
                          name="confirm"
                          required
                          label="Confirmo que se cancela la salida: se reembolsarán todas las reservas pagadas y se avisará a los clientes por email. No se puede deshacer."
                        />
                        <Button
                          type="submit"
                          size="sm"
                          variant="outline"
                          className="self-start text-error-primary"
                        >
                          Cancelar salida y reembolsar
                        </Button>
                      </form>
                    </details>
                  </details>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {canManage && (
        <form
          action={createDeparture.bind(null, tour.id)}
          className="mt-5 grid grid-cols-2 items-end gap-3 rounded-xl border border-dashed border-primary p-4 md:grid-cols-3"
        >
          {back && <input type="hidden" name="back" value={back} />}
          <p className="col-span-2 flex items-center gap-2 text-base font-semibold md:col-span-3">
            <CalendarPlus aria-hidden size={18} className="text-brand-secondary" />
            Nueva salida
          </p>
          <Input label="Fecha" name="date" type="date" required />
          <Input label="Salida" name="start" type="time" defaultValue="08:00" required />
          <Input label="Regreso" name="end" type="time" />
          <Input label="Plazas" name="capacity" type="number" min={1} required />
          <Input
            label="Precio €"
            name="price"
            inputMode="decimal"
            defaultValue={euros(tour.price_from_cents)}
            required
          />
          <Input
            label="Señal online €"
            name="deposit"
            inputMode="decimal"
            hint="Por persona. Vacío = todo online."
          />
          <Button type="submit" variant="secondary">
            Añadir salida
          </Button>
        </form>
      )}

      {past.length > 0 && (
        <details className="mt-5 text-sm">
          <summary className="cursor-pointer font-semibold text-tertiary">Salidas pasadas</summary>
          <Table className="mt-2">
            <thead>
              <tr>
                <th className={th}>Fecha</th>
                <th className={th}>Plazas</th>
                <th className={th}>Estado</th>
              </tr>
            </thead>
            <tbody>
              {past.map((d) => (
                <tr key={d.id}>
                  <td className={td}>{formatDateShort(d.starts_at)}</td>
                  <td className={td}>
                    {d.seats_taken} / {d.capacity}
                  </td>
                  <td className={td}>
                    <DepartureStatus status={d.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </details>
      )}
    </>
  );
}
