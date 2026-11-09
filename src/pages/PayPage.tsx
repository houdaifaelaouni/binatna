import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api, type BookingRequest } from "../lib/api";
import { getTrip, departureDate } from "../data/trips";
import { euros, longDate } from "../lib/format";
import { stripeUrl } from "../lib/payments";
import { TEAM_NUMBER, waLink } from "../lib/whatsapp";
import { setLastRequest } from "../lib/storage";
import { Notice, Page } from "../components/Layout";

export default function PayPage() {
  const [params] = useSearchParams();
  const ref = (params.get("r") || "").toUpperCase();
  const [req, setReq] = useState<BookingRequest | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!ref) {
      setError("A este enlace de pago le falta la referencia de la reserva.");
      return;
    }
    api.getRequest(ref).then((r) => { setReq(r); setLastRequest(r.tripId, r.id); }).catch(() => setError(`No hemos encontrado la reserva ${ref}.`));
  }, [ref]);

  if (error) return <Page narrow><Notice tone="error">{error}</Notice><a className="btn btn-wa mt-4" href={waLink(TEAM_NUMBER, `¡Hola! Tengo un problema con el enlace de pago ${ref}`)}>Escríbenos</a></Page>;
  if (!req) return <Page narrow><p className="text-ink-soft">Cargando…</p></Page>;

  const trip = getTrip(req.tripId);
  const url = stripeUrl(req.tripId, req.id);

  return (
    <Page narrow>
      <p className="kicker">Pago · {req.id}</p>
      <h1 className="mt-2 text-5xl font-bold uppercase">{req.tripTitle}</h1>
      {trip && <p className="mt-2 text-lg text-ink-soft">{longDate(departureDate(trip))} · salida a las {trip.departTime} desde {trip.meetingPoint}</p>}

      {req.status === "paid" ? (
        <div className="mt-8 space-y-4">
          <Notice tone="ok">Esta reserva ya está pagada.</Notice>
          <Link className="btn btn-pine" to={`/generate-pass?ref=${req.id}`}>Consigue tu billete</Link>
        </div>
      ) : (
        <>
          <div className="ticket mt-8">
            <div className="flex-1 p-5">
              <p className="label">Estás pagando</p>
              <p className="text-2xl font-semibold">{req.places} plaza{req.places > 1 ? "s" : ""} · {req.name}</p>
              <p className="mt-3 text-sm text-ink-soft">En la página de Stripe, pon la <strong>cantidad en {req.places}</strong> para que el total coincida.</p>
            </div>
            <div className="stub perf-v">
              <span className="text-xs uppercase tracking-widest text-paper/70">Total</span>
              <span className="font-display text-4xl font-bold">{euros(req.amountCents)}</span>
            </div>
          </div>
          {req.status === "underpaid" && <div className="mt-4"><Notice tone="error">Hemos recibido {euros(req.paidCents ?? 0)}, menos que el total. Escribe al equipo de reservas antes de volver a pagar.</Notice></div>}
          {url ? (
            <a href={url} className="btn btn-primary mt-6 w-full">Pagar {euros(req.amountCents)} con Stripe</a>
          ) : (
            <div className="mt-6"><Notice tone="warn">El pago online todavía no está disponible para esta excursión. Escribe al equipo de reservas.</Notice></div>
          )}
          <p className="mt-3 text-center text-xs text-ink-soft">Irás a la página de pago segura de Stripe. Nunca vemos los datos de tu tarjeta.</p>
        </>
      )}
    </Page>
  );
}
