import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { api, type BookingRequest } from "../lib/api";
import { getTrip, departureDate } from "../data/trips";
import { euros, longDate } from "../lib/format";
import { TEAM_NUMBER, prettyNumber, waLink } from "../lib/whatsapp";
import { Notice, Page } from "../components/Layout";

type Contact = { name: string; email: string; phone: string };

export function buildTeamMessage(req: BookingRequest, contact?: Contact) {
  const trip = getTrip(req.tripId);
  return [
    `¡Hola Binatna! Me gustaría reservar:`,
    ``,
    `Ref: ${req.id}`,
    `Excursión: ${req.tripTitle}${trip ? ` (${longDate(departureDate(trip))}, ${trip.departTime})` : ""}`,
    `Plazas: ${req.places}`,
    `Total: ${euros(req.amountCents)}`,
    contact ? `Nombre: ${contact.name}` : `Nombre: ${req.name}`,
    contact ? `Email: ${contact.email}` : null,
    contact ? `WhatsApp: ${contact.phone}` : null,
  ].filter((l) => l !== null).join("\n");
}

export default function RequestPage() {
  const { requestId = "" } = useParams();
  const { state } = useLocation() as { state: (Contact & { opened?: boolean }) | null };
  const [req, setReq] = useState<BookingRequest | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.getRequest(requestId).then(setReq).catch(() => setError("No hemos encontrado esa solicitud."));
  }, [requestId]);

  if (error) return <Page narrow><Notice tone="error">{error}</Notice><p className="mt-4"><Link to="/" className="underline">Volver a las excursiones</Link></p></Page>;
  if (!req) return <Page narrow><p className="text-ink-soft">Cargando…</p></Page>;

  const contact = state && state.name ? { name: state.name, email: state.email, phone: state.phone } : undefined;
  const wa = waLink(TEAM_NUMBER, buildTeamMessage(req, contact));
  const trip = getTrip(req.tripId);

  return (
    <Page narrow>
      <p className="kicker">Solicitud {req.status === "paid" ? "pagada" : "recibida"}</p>
      <h1 className="mt-2 text-5xl font-bold uppercase">Ahora pulsa Enviar en WhatsApp</h1>
      <p className="mt-3 text-lg text-ink-soft">
        {state?.opened ? "WhatsApp se ha abierto en una pestaña nueva con tu solicitud ya escrita." : "Pulsa el botón de abajo para abrir WhatsApp con tu solicitud ya escrita."}{" "}
        Envíala a <strong>{prettyNumber(TEAM_NUMBER)}</strong> y te responderemos con el enlace de pago.
      </p>

      <div className="ticket mt-8">
        <div className="flex-1 p-5">
          <p className="label">Referencia</p>
          <p className="font-mono text-2xl tracking-widest">{req.id}</p>
          <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
            <div><dt className="text-ink-soft">Excursión</dt><dd className="font-semibold">{req.tripTitle}</dd></div>
            {trip && <div><dt className="text-ink-soft">Fecha</dt><dd className="font-semibold">{longDate(departureDate(trip))}</dd></div>}
            <div><dt className="text-ink-soft">Plazas</dt><dd className="font-semibold">{req.places}</dd></div>
            <div><dt className="text-ink-soft">Nombre</dt><dd className="font-semibold">{req.name}</dd></div>
          </dl>
        </div>
        <div className="stub perf-v">
          <span className="text-xs uppercase tracking-widest text-paper/70">Total</span>
          <span className="font-display text-4xl font-bold">{euros(req.amountCents)}</span>
        </div>
      </div>

      <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-wa mt-6 w-full">Abrir WhatsApp</a>

      <ol className="mt-8 space-y-3 text-ink-soft">
        <li><strong className="text-ink">1.</strong> Envía el mensaje. Guarda la referencia: <span className="font-mono">{req.id}</span>.</li>
        <li><strong className="text-ink">2.</strong> Comprobamos el autocar y te respondemos con un enlace de pago de Stripe.</li>
        <li><strong className="text-ink">3.</strong> Después de pagar, Stripe te lleva a un formulario para <Link className="underline" to="/generate-pass">generar tu billete</Link>.</li>
      </ol>
      <p className="mt-6 text-sm text-ink-soft">Las plazas no se reservan hasta que pagas. ¿Quieres cambiar el número? <Link className="underline" to={`/trips/${req.tripId}`}>Edita la solicitud</Link>.</p>
    </Page>
  );
}
