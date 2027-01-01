import { cashCents, depositDue, onlineCents } from "@/lib/booking/quote";
import { pickupLabel } from "@/lib/booking/pickup";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Flash } from "@/components/admin/flash";
import { TicketRefLink, WhatsappTicketLink } from "@/components/admin/ticket-links";
import { BookingStatus, PageTitle, Panel, Table, td, th } from "@/components/admin/ui";
import { Button } from "@/components/admin/button";
import { Checkbox, Select } from "@/components/admin/fields";
import {
  cancelPaidWithoutRefund,
  cancelPendingBooking,
  refundBookingAction,
  resendBookingEmail,
  setPaidInFull,
} from "@/lib/admin/booking-actions";
import { bookingCanBeAnonymised } from "@/lib/admin/privacy";
import { anonymiseBookingAction } from "@/lib/admin/privacy-actions";
import { requireStaff } from "@/lib/auth/staff";
import { createClient } from "@/lib/supabase/server";
import { formatDateLong, formatPrice, formatTime } from "@/lib/tours/format";

export const metadata: Metadata = { title: "Reserva" };

const dateTime = (iso: string) =>
  new Intl.DateTimeFormat("es-ES", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "Europe/Madrid",
  }).format(new Date(iso));
const EMAIL_LABELS: Record<string, string> = {
  confirmation: "Confirmación",
  owner_alert: "Aviso al propietario",
  payment_failed: "Pago fallido",
  payment_request: "Enlace de pago",
  cancellation: "Cancelación",
  ticket: "Ticket",
};

export default async function BookingDetail({
  params,
  searchParams,
}: PageProps<"/admin/reservas/[id]">) {
  await requireStaff("reservas");
  const { id } = await params;
  const { ok, error } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const db = await createClient();
  const { data: b } = await db
    .from("bookings")
    .select(
      "*, tour_departures(id, starts_at, ends_at, price_cents, deposit_cents, tours(id, title))",
    )
    .eq("id", id)
    .maybeSingle();
  if (!b) notFound();
  const [{ data: payments }, { data: emails }, { data: log }] = await Promise.all([
    db
      .from("payments")
      .select("id, provider, provider_ref, amount_cents, status, created_at, refunded_at")
      .eq("booking_id", id)
      .order("created_at"),
    db
      .from("booking_emails")
      .select("kind, status, attempts, updated_at, error")
      .eq("booking_id", id)
      .order("created_at"),
    db
      .from("audit_log")
      .select("id, action, created_at")
      .eq("entity", "bookings")
      .eq("entity_id", id)
      .order("created_at", { ascending: false })
      .limit(20),
  ]);
  const dep = b.tour_departures;
  const paidByHand =
    b.status === "paid" &&
    !!payments?.some((p) => p.provider === "manual" && p.status === "succeeded");
  const cashDue = cashCents(b) > 0;
  const hasDeposit = depositDue(dep.deposit_cents, dep.price_cents, b.travellers) !== null;

  return (
    <>
      <PageTitle
        back={{ href: "/admin/reservas", label: "Reservas" }}
        actions={
          <div className="flex items-center gap-2">
            <BookingStatus status={b.status} />
            <a
              href={`/admin/exportar/ticket/${b.id}`}
              target="_blank"
              rel="noopener"
              className="rounded-lg bg-brand-solid px-3 py-2 text-sm font-semibold text-white hover:bg-brand-solid_hover"
            >
              Ticket PDF
            </a>
          </div>
        }
      >
        Reserva <TicketRefLink id={b.id} reference={b.reference} />
      </PageTitle>
      <Flash ok={ok} error={error} />
      <div className="grid gap-x-6 lg:grid-cols-2">
        <Panel title="Cliente">
          <dl className="grid grid-cols-[120px_1fr] gap-y-1 text-sm">
            <dt className="text-tertiary">Nombre</dt>
            <dd>{b.customer_name}</dd>
            <dt className="text-tertiary">Email</dt>
            <dd>
              <a className="text-brand-secondary hover:underline" href={`mailto:${b.email}`}>
                {b.email}
              </a>
            </dd>
            <dt className="text-tertiary">Teléfono</dt>
            <dd>
              <WhatsappTicketLink
                phone={b.phone}
                booking={{
                  id: b.id,
                  reference: b.reference,
                  customerName: b.customer_name,
                  title: dep.tours.title,
                  startsAt: dep.starts_at,
                }}
              />
            </dd>
            {b.pickup_point && (
              <>
                <dt className="text-tertiary">Punto de subida</dt>
                <dd className="font-semibold">{pickupLabel(b.pickup_point)}</dd>
              </>
            )}
            <dt className="text-tertiary">Comentarios</dt>
            <dd className="whitespace-pre-line">{b.pickup_note || "—"}</dd>
            {b.notes && (
              <>
                <dt className="text-tertiary">Notas</dt>
                <dd>{b.notes}</dd>
              </>
            )}
          </dl>
        </Panel>
        <Panel title="Excursión">
          <dl className="grid grid-cols-[120px_1fr] gap-y-1 text-sm">
            <dt className="text-tertiary">Excursión</dt>
            <dd>
              <Link
                className="text-brand-secondary hover:underline"
                href={`/admin/excursiones/${dep.tours.id}`}
              >
                {dep.tours.title}
              </Link>
            </dd>
            <dt className="text-tertiary">Fecha</dt>
            <dd className="first-letter:uppercase">
              {formatDateLong(dep.starts_at)} · {formatTime(dep.starts_at)}
            </dd>
            <dt className="text-tertiary">Viajeros</dt>
            <dd>{b.travellers}</dd>
            <dt className="text-tertiary">Total</dt>
            <dd className="font-semibold">{formatPrice(b.total_cents)}</dd>
            {cashCents(b) > 0 && (
              <>
                <dt className="text-tertiary">Señal online €</dt>
                <dd>{formatPrice(onlineCents(b))}</dd>
                <dt className="text-tertiary">Efectivo el día</dt>
                <dd className="font-semibold">{formatPrice(cashCents(b))}</dd>
              </>
            )}
            <dt className="text-tertiary">Creada</dt>
            <dd>{dateTime(b.created_at)}</dd>
          </dl>
        </Panel>
      </div>

      <Panel title="Pagos">
        {payments?.length ? (
          <Table>
            <thead>
              <tr>
                <th className={th}>Fecha</th>
                <th className={th}>Método</th>
                <th className={th}>Referencia</th>
                <th className={th}>Importe</th>
                <th className={th}>Estado</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.id}>
                  <td className={td}>{dateTime(p.created_at)}</td>
                  <td className={td}>
                    {p.provider === "redsys"
                      ? "Tarjeta (Redsys)"
                      : p.provider === "paycomet"
                        ? "Tarjeta (PAYCOMET)"
                        : p.provider === "stripe"
                          ? "Tarjeta (Stripe)"
                          : "Manual"}
                  </td>
                  <td className={td}>{p.provider_ref}</td>
                  <td className={td}>{formatPrice(p.amount_cents)}</td>
                  <td className={td}>
                    {
                      {
                        pending: "Iniciado",
                        succeeded: "Cobrado",
                        failed: "Fallido",
                        refunded: "Reembolsado",
                      }[p.status]
                    }
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        ) : (
          <p className="text-sm text-tertiary">Sin intentos de pago.</p>
        )}
      </Panel>

      <div className="grid gap-x-6 lg:grid-cols-2">
        <Panel title="Emails">
          <ul className="mb-3 text-sm">
            {(emails ?? []).map((e) => (
              <li key={e.kind}>
                {EMAIL_LABELS[e.kind]}:{" "}
                {e.status === "sent" ? "enviado" : e.status === "failed" ? "falló" : "enviando"}
                {e.attempts > 1 && ` (${e.attempts} envíos)`} · {dateTime(e.updated_at)}
              </li>
            ))}
            {!emails?.length && <li className="text-tertiary">Ningún email enviado.</li>}
          </ul>
          <form
            action={resendBookingEmail.bind(null, b.id)}
            className="flex flex-wrap items-end gap-2"
          >
            <Select
              label="Reenviar"
              name="kind"
              defaultValue={b.status === "paid" ? "confirmation" : "payment_request"}
            >
              <option value="confirmation">Confirmación al cliente</option>
              <option value="owner_alert">Aviso al propietario</option>
              <option value="payment_request">Enlace de pago (reserva pendiente)</option>
              <option value="payment_failed">Aviso de pago fallido</option>
              <option value="cancellation">Cancelación al cliente</option>
            </Select>
            <Button type="submit" variant="secondary" className="h-10">
              Reenviar
            </Button>
          </form>
        </Panel>
        <Panel title="Acciones">
          {paidByHand && (cashDue || hasDeposit) && (
            <form
              action={setPaidInFull.bind(null, b.id, cashDue)}
              className="mb-4 flex flex-col gap-2 border-b border-secondary pb-4 text-sm"
            >
              <p>
                {cashDue
                  ? "¿Ya lo ha pagado todo? El ticket deja de pedir efectivo al subir. Solo cambia esta reserva y no se avisa al cliente."
                  : "Pagado completo: el ticket no pide efectivo al subir."}
              </p>
              <Button type="submit" variant="outline" className="self-start">
                {cashDue ? "Marcar pagado completo" : "Volver a pedir el efectivo"}
              </Button>
            </form>
          )}
          {b.status === "paid" && (
            <form
              action={refundBookingAction.bind(null, b.id)}
              className="flex flex-col gap-2 text-sm"
            >
              <Checkbox
                name="confirm"
                required
                label={`Reembolsar ${formatPrice(onlineCents(b))}, liberar las plazas y avisar al cliente. No se puede deshacer.`}
              />
              <Button type="submit" variant="outline" className="self-start text-error-primary">
                Reembolsar reserva
              </Button>
            </form>
          )}
          {b.status === "paid" && (
            <form
              action={cancelPaidWithoutRefund.bind(null, b.id)}
              className="mt-4 flex flex-col gap-2 border-t border-secondary pt-4 text-sm"
            >
              <Checkbox
                name="confirm"
                required
                label="Cancelar sin devolver el dinero: el ticket deja de valer y las plazas se liberan. Una salida completa sigue cerrada en la web. No se avisa al cliente. No se puede deshacer."
              />
              <Button type="submit" variant="outline" className="self-start text-error-primary">
                Cancelar sin reembolso
              </Button>
            </form>
          )}
          {b.status === "pending" && (
            <form action={cancelPendingBooking.bind(null, b.id)}>
              <p className="mb-2 text-sm">Pendiente de pago. Cancelarla libera sus plazas.</p>
              <Button type="submit" variant="outline">
                Cancelar reserva pendiente
              </Button>
            </form>
          )}
          {(b.status === "cancelled" || b.status === "refunded") && (
            <p className="text-sm text-tertiary">Reserva cerrada.</p>
          )}
          {bookingCanBeAnonymised(b.status, dep?.starts_at) &&
            b.customer_name !== "Anonimizado" && (
              <form
                action={anonymiseBookingAction.bind(null, b.id)}
                className="mt-4 flex flex-col gap-2 border-t border-secondary pt-4 text-sm"
              >
                <p className="text-tertiary">
                  Derecho de supresión: borra nombre, email, teléfono y notas. Se conservan la
                  referencia, el importe y las fechas para la contabilidad.
                </p>
                <Checkbox
                  name="confirm"
                  required
                  label="Anonimizar los datos personales de esta reserva. No se puede deshacer."
                />
                <Button type="submit" variant="outline" className="self-start text-error-primary">
                  Anonimizar datos
                </Button>
              </form>
            )}
        </Panel>
      </div>

      {log && log.length > 0 && (
        <Panel title="Historial">
          <ul className="text-sm text-tertiary">
            {log.map((l) => (
              <li key={l.id}>
                {dateTime(l.created_at)} · {l.action}
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </>
  );
}
