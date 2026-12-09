import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api, ApiError, type BookingRequest } from "../lib/api";
import { getTrip, departureDate } from "../data/trips";
import { euros, longDate } from "../lib/format";
import { TEAM_NUMBER, waLink } from "../lib/whatsapp";
import { setLastRequest } from "../lib/storage";
import { Notice, Page } from "../components/Layout";

// Always two decimals in the payment summary (30,00 €, 0,90 €, 30,90 €).
const money = (cents: number) => new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", minimumFractionDigits: 2 }).format(cents / 100);

// The checkout step: the only place the 3% bank fee is shown. The trip page shows the normal price.
export default function PayPage() {
  const [params] = useSearchParams();
  const ref = (params.get("r") || "").toUpperCase();
  const [req, setReq] = useState<BookingRequest | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [payError, setPayError] = useState(params.get("ko") ? "El pago no se ha completado. Puedes intentarlo de nuevo." : "");

  useEffect(() => {
    if (!ref) {
      setError("A este enlace de pago le falta la referencia de la reserva.");
      return;
    }
    api.getRequest(ref).then((r) => { setReq(r); setLastRequest(r.tripId, r.id); }).catch(() => setError(`No hemos encontrado la reserva ${ref}.`));
  }, [ref]);

  if (error) return <Page narrow><Notice tone="error">{error}</Notice><a className="btn btn-wa mt-4" href={waLink(TEAM_NUMBER, `¡Hola! Tengo un problema con el pago ${ref}`)}>Escríbenos</a></Page>;
  if (!req) return <Page narrow><p className="text-ink-soft">Cargando…</p></Page>;

  const trip = getTrip(req.tripId);
  const b = req.breakdown;

  async function pay() {
    if (!req) return;
    setBusy(true);
    setPayError("");
    try {
      const co = await api.checkout(req.id);
      if (co.fields) {
        // Redsys: the browser posts the signed fields to the bank's payment page.
        const form = document.createElement("form");
        form.method = "POST";
        form.action = co.url;
        for (const [name, value] of Object.entries(co.fields)) {
          const input = document.createElement("input");
          input.type = "hidden";
          input.name = name;
          input.value = value;
          form.appendChild(input);
        }
        document.body.appendChild(form);
        form.submit();
      } else window.location.href = co.url;
    } catch (e) {
      const body = e instanceof ApiError ? e.body : null;
      setPayError(body?.message || "No hemos podido abrir la página de pago. Inténtalo de nuevo en un momento o escríbenos por WhatsApp.");
      setBusy(false);
    }
  }

  return (
    <Page narrow>
      <p className="kicker">Pago · {req.id}</p>
      <h1 className="mt-2 text-5xl font-bold uppercase">{req.tripTitle}</h1>
      {trip && <p className="mt-2 text-lg text-ink-soft">{longDate(departureDate(trip))} · salida a las {trip.departTime} desde {trip.meetingPoint}</p>}

      {req.status === "paid" ? (
        <div className="mt-8 space-y-4">
          <Notice tone="ok">Esta reserva ya está pagada.</Notice>
          <Link className="btn btn-pine" to={req.passes[0] ? `/pass/${req.passes[0].code}` : `/generate-pass?ref=${req.id}`}>Ver mi billete</Link>
        </div>
      ) : (
        <>
          <p className="mt-6 text-ink-soft">{req.places} plaza{req.places > 1 ? "s" : ""} · a nombre de <strong className="text-ink">{req.name}</strong></p>

          {b && (
            <table className="mt-4 w-full overflow-hidden rounded-xl bg-card text-left shadow-sm" aria-label="Resumen del pago">
              <tbody className="divide-y divide-line">
                <tr>
                  <th scope="row" className="p-4 font-normal">
                    Importe
                    {req.places > 1 && <span className="block text-sm text-ink-soft">{money(b.nowPerPlaceCents)} × {req.places} plazas</span>}
                  </th>
                  <td className="p-4 text-right font-semibold tabular-nums">{money(b.baseCents)}</td>
                </tr>
                {b.feeCents > 0 && (
                  <tr>
                    <th scope="row" className="p-4 font-normal">Gastos bancarios (3%)</th>
                    <td className="p-4 text-right font-semibold tabular-nums">{money(b.feeCents)}</td>
                  </tr>
                )}
                <tr className="bg-ink text-paper">
                  <th scope="row" className="p-4 font-display text-xl font-bold uppercase">Total</th>
                  <td className="p-4 text-right font-display text-3xl font-bold tabular-nums">{money(b.totalCents)}</td>
                </tr>
              </tbody>
            </table>
          )}

          {b && (
            <p className="mt-4 rounded-lg border-2 border-amber bg-amber/10 p-4 text-ink">
              Ahora vas a pagar <strong>{money(b.baseCents)}</strong>
              {req.places > 1 ? ` (${money(b.nowPerPlaceCents)} por plaza)` : ""}
              {b.feeCents > 0 ? `, más ${money(b.feeCents)} de gastos bancarios.` : "."}
            </p>
          )}

          {req.status === "underpaid" && <div className="mt-4"><Notice tone="error">Hemos recibido {euros(req.paidCents ?? 0)}, menos que el total. Escribe al equipo de reservas antes de volver a pagar.</Notice></div>}
          {payError && <div className="mt-4"><Notice tone="warn">{payError}</Notice></div>}

          <button type="button" onClick={pay} disabled={busy || !b} className="btn btn-primary mt-6 w-full">
            {busy ? "Abriendo el pago…" : `Pagar ${b ? money(b.totalCents) : ""} con tarjeta`}
          </button>
          {payError && <a className="btn btn-wa mt-3 w-full" href={waLink(TEAM_NUMBER, `¡Hola! Quiero pagar mi reserva ${req.id} (${req.places} plaza${req.places > 1 ? "s" : ""}).`)}>Escribir por WhatsApp</a>}
          <p className="mt-3 text-center text-xs text-ink-soft">Irás a la página de pago segura del banco (Redsys). Nunca vemos los datos de tu tarjeta.</p>
          <p className="mt-6 text-center text-sm"><Link className="underline" to={`/trips/${req.tripId}`}>Cambiar plazas o datos</Link></p>
        </>
      )}
    </Page>
  );
}
