import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getTrip, departureDate, placesLeft, MAX_PLACES, type Trip } from "../data/trips";
import { euros, longDate } from "../lib/format";
import { api, ApiError } from "../lib/api";
import { setLastRequest, lastRequest } from "../lib/storage";
import { buildTeamMessage } from "./RequestPage";
import { TEAM_NUMBER, waLink } from "../lib/whatsapp";
import Scene from "../components/Scene";
import { Notice, Page } from "../components/Layout";

export default function TripPage() {
  const { tripId } = useParams();
  const trip = getTrip(tripId);
  const navigate = useNavigate();
  const [places, setPlaces] = useState(2);
  const [form, setForm] = useState({ name: "", email: "", phone: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const [fallbackUrl, setFallbackUrl] = useState("");

  if (!trip) {
    return (
      <Page narrow>
        <h1 className="text-5xl font-bold uppercase">Trip not found</h1>
        <p className="mt-3"><Link className="underline" to="/">Back to all departures</Link></p>
      </Page>
    );
  }
  const left = placesLeft(trip);
  const max = Math.min(MAX_PLACES, left);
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
          ? "Our booking system is busy, so we opened WhatsApp with your request written out. Just press Send and we'll confirm by hand."
          : "Our booking system is busy. Tap below to send your request on WhatsApp instead, and we'll confirm by hand.");
      }
    } finally {
      setBusy(false);
    }
  }

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  return (
    <>
      <div className="relative">
        <Scene scene={trip.scene} className="h-48 w-full sm:h-64" />
      </div>
      <Page>
        <div className="grid gap-10 lg:grid-cols-[1.3fr_1fr]">
          <div>
            <p className="kicker">{trip.region}</p>
            <h1 className="mt-2 text-5xl font-bold uppercase sm:text-6xl">{trip.title}</h1>
            <p className="mt-4 text-lg text-ink-soft">{trip.blurb}</p>
            <ul className="mt-6 space-y-2">
              {trip.highlights.map((h) => (
                <li key={h} className="flex gap-3"><span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-amber" />{h}</li>
              ))}
            </ul>
            <dl className="mt-8 grid gap-4 rounded-lg border-2 border-line p-5 sm:grid-cols-2">
              <div><dt className="label">Date</dt><dd className="text-lg font-semibold">{longDate(departureDate(trip))}</dd></div>
              <div><dt className="label">Times</dt><dd className="text-lg font-semibold">{trip.departTime} → {trip.returnTime}</dd></div>
              <div className="sm:col-span-2"><dt className="label">Meeting point</dt><dd className="text-lg font-semibold">{trip.meetingPoint}</dd></div>
            </dl>
          </div>

          <form onSubmit={submit} noValidate className="h-fit rounded-xl bg-card p-6 shadow-[0_8px_30px_-14px_rgba(27,33,28,0.4)]">
            <div className="flex items-baseline justify-between">
              <h2 className="text-3xl font-bold uppercase">Request places</h2>
              <span className={`text-sm font-semibold ${left <= 15 ? "text-rust" : "text-pine"}`}>{left} left</span>
            </div>

            <div className="mt-5">
              <span className="label" id="places-label">Places</span>
              <div className="flex items-center gap-3" role="group" aria-labelledby="places-label">
                <button type="button" className="btn btn-ghost !h-12 !w-12 !p-0 !text-2xl" onClick={() => setPlaces(Math.max(1, places - 1))} disabled={places <= 1} aria-label="One fewer place">−</button>
                <output className="w-12 text-center font-display text-4xl font-bold" aria-live="polite">{places}</output>
                <button type="button" className="btn btn-ghost !h-12 !w-12 !p-0 !text-2xl" onClick={() => setPlaces(Math.min(max, places + 1))} disabled={places >= max} aria-label="One more place">+</button>
                <span className="ml-auto text-right text-sm text-ink-soft">{euros(trip.priceCents)} × {places}<br /><strong className="font-display text-3xl text-ink">{euros(total)}</strong></span>
              </div>
              {errors.places && <p className="mt-1 text-sm text-rust">{errors.places}</p>}
            </div>

            <div className="mt-5 space-y-4">
              <Field id="name" label="Full name" error={errors.name}><input id="name" className="field" autoComplete="name" value={form.name} onChange={set("name")} required /></Field>
              <Field id="email" label="Email" error={errors.email}><input id="email" type="email" className="field" autoComplete="email" value={form.email} onChange={set("email")} required /></Field>
              <Field id="phone" label="WhatsApp number" error={errors.phone} hint="With country code, e.g. +34 600 123 456"><input id="phone" type="tel" className="field" autoComplete="tel" value={form.phone} onChange={set("phone")} required /></Field>
            </div>

            {failure && (
              <div className="mt-4 space-y-3">
                <Notice tone="warn">{failure}</Notice>
                {fallbackUrl && <a href={fallbackUrl} target="_blank" rel="noopener noreferrer" className="btn btn-wa w-full">Send on WhatsApp</a>}
              </div>
            )}

            <button type="submit" className="btn btn-wa mt-6 w-full" disabled={busy || left === 0}>
              {busy ? "Sending…" : left === 0 ? "Sold out" : "Request on WhatsApp"}
            </button>
            <p className="mt-3 text-center text-xs text-ink-soft">Nothing is charged yet. We confirm availability, then send you a Stripe payment link.</p>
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
    `Hola Binatna! I'd like to book:`,
    ``,
    `Trip: ${trip.title} (${longDate(departureDate(trip))}, ${trip.departTime})`,
    `Places: ${places}`,
    `Total: ${euros(trip.priceCents * places)}`,
    `Name: ${c.name}`,
    `Email: ${c.email}`,
    `WhatsApp: ${c.phone}`,
    ``,
    `(Sent without a reference: the booking system was unavailable.)`,
  ].join("\n");
}
