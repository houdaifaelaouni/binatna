import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getTrip, departureDate, placesLeft, MAX_PLACES, type Trip } from "../data/trips";
import { euros, longDate } from "../lib/format";
import { api, ApiError } from "../lib/api";
import { setLastRequest, lastRequest } from "../lib/storage";
import { buildTeamMessage } from "./RequestPage";
import { TEAM_NUMBER, waLink } from "../lib/whatsapp";
import Scene from "../components/Scene";
import Program, { ProgramMini, RouteStrip, useReveal } from "../components/Program";
import { Notice, Page } from "../components/Layout";

export default function TripPage() {
  const { tripId } = useParams();
  const trip = getTrip(tripId);
  const navigate = useNavigate();
  const galleryRef = useReveal<HTMLDivElement>();
  const [wanted, setWanted] = useState(2);
  const [form, setForm] = useState({ name: "", email: "", phone: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const [fallbackUrl, setFallbackUrl] = useState("");

  if (!trip) {
    return (
      <Page narrow>
        <h1 className="text-5xl font-bold uppercase">Excursión no encontrada</h1>
        <p className="mt-3"><Link className="underline" to="/">Volver a todas las salidas</Link></p>
      </Page>
    );
  }
  const left = placesLeft(trip);
  const max = Math.min(MAX_PLACES, left);
  // Two places are suggested, but never more than the departure has left (or it would 400 on submit).
  const places = Math.min(wanted, Math.max(1, max));
  const total = trip.priceCents * places;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!trip) return;
    setBusy(true);
    setFailure("");
    setFallbackUrl("");
    setErrors({});
    // Open the WhatsApp window synchronously so pop-up blockers allow it, then point it at the message.
    const win = window.open("", "_blank");
    try {
      const prev = lastRequest(trip.id);
      const req = await api.createRequest({ id: prev ?? undefined, tripId: trip.id, places, ...form });
      setLastRequest(trip.id, req.id);
      const url = waLink(TEAM_NUMBER, buildTeamMessage(req, { ...form }));
      if (win) win.location.href = url;
      navigate(`/request/${req.id}`, { state: { ...form, opened: !!win } });
    } catch (err) {
      if (err instanceof ApiError && err.body?.errors) {
        win?.close();
        setErrors(err.body.errors);
      } else {
        // The booking system is down: don't lose the booking. Send the full request on WhatsApp instead.
        const url = waLink(TEAM_NUMBER, fallbackMessage(trip, places, form));
        if (win) win.location.href = url;
        setFallbackUrl(url);
        setFailure(win
          ? "Nuestro sistema de reservas está ocupado, así que hemos abierto WhatsApp con tu solicitud escrita. Pulsa Enviar y te confirmaremos a mano."
          : "Nuestro sistema de reservas está ocupado. Pulsa abajo para enviar tu solicitud por WhatsApp y te confirmaremos a mano.");
      }
    } finally {
      setBusy(false);
    }
  }

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  return (
    <>
      <div className="relative overflow-hidden">
        {trip.photos?.length
          ? <img src={trip.photos[0].src} alt={trip.photos[0].alt} className="hero-photo h-64 w-full object-cover sm:h-[28rem]" />
          : <Scene scene={trip.scene} className="h-48 w-full sm:h-64" />}
        <div className="snow" aria-hidden />
        {trip.photos?.[0]?.credit && <p className="absolute bottom-1 right-2 text-[10px] text-white/80 drop-shadow">{trip.photos[0].credit}</p>}
      </div>
      <Page>
        <div className="grid gap-10 lg:grid-cols-[1.3fr_1fr]">
          <div>
            <p className="kicker">{trip.region}</p>
            <h1 className="mt-2 text-5xl font-bold uppercase sm:text-6xl">{trip.title}</h1>
            <p className="mt-4 text-lg text-ink-soft">{trip.blurb}</p>
            {trip.photos && trip.photos.length > 1 && (
              <div ref={galleryRef} className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {trip.photos.slice(1).map((p, i) => (
                  <figure key={p.src} className="reveal" style={{ transitionDelay: `${i * 80}ms` }}>
                    <div className="photo-zoom rounded-md"><img src={p.src} alt={p.alt} className="aspect-[4/3] w-full object-cover" loading="lazy" /></div>
                    {p.credit && <figcaption className="mt-1 text-[10px] text-ink-soft">{p.credit}</figcaption>}
                  </figure>
                ))}
              </div>
            )}
            <ul className="mt-6 space-y-2">
              {trip.highlights.map((h) => (
                <li key={h} className="flex gap-3"><span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-amber" />{h}</li>
              ))}
            </ul>
            {trip.program && (
              <section className="mt-10">
                <p className="kicker">Hoja de ruta</p>
                <h2 className="mt-1 text-4xl font-bold uppercase">Programa del viaje</h2>
                <div className="mt-5"><RouteStrip stops={["Barcelona", "Grandvalira", "Andorra la Vella", "Barcelona"]} /></div>
                <Program steps={trip.program} />
                <p className="mt-4 text-xs text-ink-soft">Horarios aproximados: pueden variar según el tráfico y la meteorología.</p>
              </section>
            )}
            <dl className="mt-8 grid gap-4 rounded-lg border-2 border-line p-5 sm:grid-cols-2">
              <div><dt className="label">Fecha</dt><dd className="text-lg font-semibold">{longDate(departureDate(trip))}</dd></div>
              <div><dt className="label">Horario</dt><dd className="text-lg font-semibold">{trip.departTime} → {trip.returnTime}</dd></div>
              <div className="sm:col-span-2"><dt className="label">Punto de encuentro</dt><dd className="text-lg font-semibold">{trip.meetingPoint}</dd></div>
            </dl>
          </div>

          <form onSubmit={submit} noValidate className="h-fit rounded-xl bg-card p-6 shadow-[0_8px_30px_-14px_rgba(27,33,28,0.4)]">
            <div className="flex items-baseline justify-between">
              <h2 className="text-3xl font-bold uppercase">Reserva tus plazas</h2>
              <span className={`text-sm font-semibold ${left <= 15 ? "text-rust" : "text-pine"}`}>{left} libres</span>
            </div>

            <div className="mt-5">
              <span className="label" id="places-label">Plazas</span>
              <div className="flex items-center gap-3" role="group" aria-labelledby="places-label">
                <button type="button" className="btn btn-ghost !h-12 !w-12 !p-0 !text-2xl" onClick={() => setWanted(Math.max(1, places - 1))} disabled={places <= 1} aria-label="Una plaza menos">−</button>
                <output className="w-12 text-center font-display text-4xl font-bold" aria-live="polite">{places}</output>
                <button type="button" className="btn btn-ghost !h-12 !w-12 !p-0 !text-2xl" onClick={() => setWanted(Math.max(1, Math.min(max, places + 1)))} disabled={places >= max} aria-label="Una plaza más">+</button>
                <span className="ml-auto text-right text-sm text-ink-soft">{euros(trip.priceCents)} × {places}<br /><strong className="font-display text-3xl text-ink">{euros(total)}</strong></span>
              </div>
              {errors.places && <p className="mt-1 text-sm text-rust">{errors.places}</p>}
            </div>

            {trip.program && <ProgramMini steps={trip.program} />}

            <div className="mt-5 space-y-4">
              <Field id="name" label="Nombre completo" error={errors.name}><input id="name" className="field" autoComplete="name" value={form.name} onChange={set("name")} required /></Field>
              <Field id="email" label="Email" error={errors.email}><input id="email" type="email" className="field" autoComplete="email" value={form.email} onChange={set("email")} required /></Field>
              <Field id="phone" label="Número de WhatsApp" error={errors.phone} hint="Con prefijo de país, p. ej. +34 600 123 456"><input id="phone" type="tel" className="field" autoComplete="tel" value={form.phone} onChange={set("phone")} required /></Field>
            </div>

            {failure && (
              <div className="mt-4 space-y-3">
                <Notice tone="warn">{failure}</Notice>
                {fallbackUrl && <a href={fallbackUrl} target="_blank" rel="noopener noreferrer" className="btn btn-wa w-full">Enviar por WhatsApp</a>}
              </div>
            )}

            <button type="submit" className="btn btn-wa mt-6 w-full" disabled={busy || left === 0}>
              {busy ? "Enviando…" : left === 0 ? "Agotado" : "Solicitar por WhatsApp"}
            </button>
            <p className="mt-3 text-center text-xs text-ink-soft">Todavía no se cobra nada. Confirmamos la disponibilidad y te enviamos un enlace de pago de Stripe.</p>
          </form>
        </div>
      </Page>
    </>
  );
}

function Field({ id, label, error, hint, children }: { id: string; label: string; error?: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-ink-soft">{hint}</p>}
      {error && <p className="mt-1 text-sm text-rust">{error}</p>}
    </div>
  );
}

function fallbackMessage(trip: Trip, places: number, c: { name: string; email: string; phone: string }) {
  return [
    `¡Hola Binatna! Me gustaría reservar:`,
    ``,
    `Excursión: ${trip.title} (${longDate(departureDate(trip))}, ${trip.departTime})`,
    `Plazas: ${places}`,
    `Total: ${euros(trip.priceCents * places)}`,
    `Nombre: ${c.name}`,
    `Email: ${c.email}`,
    `WhatsApp: ${c.phone}`,
    ``,
    `(Enviado sin referencia: el sistema de reservas no estaba disponible.)`,
  ].join("\n");
}
