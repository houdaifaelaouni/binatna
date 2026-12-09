import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api, ApiError, type BookingRequest } from "../lib/api";
import { ON_SALE as TRIPS } from "../data/trips";
import { savePass } from "../lib/storage";
import { TEAM_NUMBER, waLink } from "../lib/whatsapp";
import { Notice, Page } from "../components/Layout";
import Program, { RouteStrip } from "../components/Program";

// Stripe sends the customer here after paying (with ?session_id=…). They fill in their details
// and the server turns the confirmed payment into one QR pass per place paid.
export default function GeneratePass() {
  const [params] = useSearchParams();
  const sessionId = params.get("session_id") || "";
  // One payment gives one ticket. With a single trip on sale it is chosen for the customer.
  const [form, setForm] = useState({ tripId: params.get("trip") || (TRIPS.length === 1 ? TRIPS[0].id : ""), name: "", email: "", phone: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: "info" | "warn" | "error"; text: string } | null>(null);
  const [result, setResult] = useState<BookingRequest | null>(null);
  const tries = useRef(0);
  const timer = useRef<number>();
  const navigate = useNavigate();

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [k]: e.target.value });

  async function submit(isRetry = false) {
    if (!isRetry) tries.current = 0;
    setBusy(true);
    setErrors({});
    if (!isRetry) setMessage(null);
    try {
      const r = await api.claimPasses({ ...form, sessionId: sessionId || undefined });
      r.passes.forEach((p) => savePass({ code: p.code, tripTitle: r.tripTitle, passenger: p.passenger }));
      // Straight to the pass only when the ticket is also on its way by email; otherwise stay on the
      // list so the customer sees that the email did not go out.
      if (r.passes.length === 1 && r.emailSent !== false) return navigate(`/pass/${r.passes[0].code}`);
      setResult(r);
    } catch (e) {
      const body = e instanceof ApiError ? e.body : null;
      if (body?.error === "pending" && tries.current++ < 10) {
        setMessage({ tone: "info", text: "Esperando a que Stripe confirme tu pago…" });
        timer.current = window.setTimeout(() => submit(true), 3000);
      } else if (body?.error === "pending") {
        setMessage({ tone: "warn", text: "Todavía no hemos recibido tu pago de Stripe. Si acabas de pagar, inténtalo de nuevo en un minuto con el mismo email que en la página de pago." });
      } else if (body?.errors) {
        setErrors(body.errors);
      } else {
        setMessage({ tone: "error", text: body?.message || "No hemos podido conectar con el sistema de reservas. Inténtalo de nuevo." });
      }
    } finally {
      setBusy(false);
    }
  }

  if (result) {
    return (
      <Page narrow>
        <p className="kicker">Pagado · {result.id}</p>
        <h1 className="mt-2 text-5xl font-bold uppercase">Tus billetes</h1>
        <p className="mt-2 text-ink-soft">{result.tripTitle}. Un billete por pasajero: comparte cada uno con la persona que viaja.</p>
        <div className="mt-4">
          <Notice tone={result.emailSent ? "ok" : "warn"}>
            {result.emailSent
              ? `También te hemos enviado los billetes por email a ${form.email}.`
              : "No hemos podido enviar los billetes por email. Guárdalos desde aquí o escríbenos por WhatsApp."}
          </Notice>
        </div>
        <ul className="mt-6 space-y-3">
          {result.passes.map((p) => (
            <li key={p.code}>
              <Link to={`/pass/${p.code}`} className="ticket items-center !flex-row hover:ring-2 hover:ring-amber">
                <span className="flex-1 p-4"><span className="block font-semibold">{p.passenger}</span><span className="font-mono text-sm text-ink-soft">{p.code}</span></span>
                <span className="px-5 font-display text-lg font-semibold uppercase text-pine">Abrir →</span>
              </Link>
            </li>
          ))}
        </ul>
      </Page>
    );
  }

  const trip = TRIPS.find((t) => t.id === form.tripId) ?? TRIPS[0];
  const hero = trip?.photos?.[0];
  const err = (k: string) => errors[k] && <p className="mt-1 text-sm text-rust">{errors[k]}</p>;

  return (
    <>
    {hero && (
      <div className="relative overflow-hidden">
        <img src={hero.src} alt={hero.alt} className="hero-photo h-48 w-full object-cover sm:h-72" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/70 to-transparent" aria-hidden />
        <div className="snow" aria-hidden />
        <p className="absolute bottom-3 left-4 right-4 font-display text-2xl font-bold uppercase text-paper sm:text-3xl">{trip?.title}</p>
        {hero.credit && <p className="absolute right-2 top-1 text-[10px] text-white/80 drop-shadow">{hero.credit}</p>}
      </div>
    )}
    <Page narrow>
      <p className="kicker">Después del pago</p>
      <h1 className="mt-2 text-5xl font-bold uppercase">Consigue tu billete</h1>
      <p className="mt-3 text-ink-soft">
        {sessionId ? "¡Gracias por tu pago! " : ""}Rellena tus datos y crearemos tu billete con código QR. Cada pago da derecho a un billete.
      </p>
      <form className="mt-6 space-y-4 rounded-xl bg-card p-6 shadow-sm" onSubmit={(e) => { e.preventDefault(); submit(); }} noValidate>
        {TRIPS.length > 1 && <div>
          <label htmlFor="trip" className="label">Excursión</label>
          <select id="trip" className="field" value={form.tripId} onChange={set("tripId")} required>
            <option value="">Elige tu excursión</option>
            {TRIPS.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
          </select>
          {err("tripId")}
        </div>}
        {TRIPS.length === 1 && <p className="font-semibold">{TRIPS[0].title} · 1 plaza</p>}
        <div>
          <label htmlFor="name" className="label">Nombre completo</label>
          <input id="name" className="field" autoComplete="name" value={form.name} onChange={set("name")} required />
          {err("name")}
        </div>
        <div>
          <label htmlFor="email" className="label">Email</label>
          <input id="email" type="email" className="field" autoComplete="email" value={form.email} onChange={set("email")} required />
          {err("email")}
        </div>
        <div>
          <label htmlFor="phone" className="label">Número de WhatsApp <span className="normal-case tracking-normal">(opcional)</span></label>
          <input id="phone" type="tel" className="field" autoComplete="tel" placeholder="+34 600 123 456" value={form.phone} onChange={set("phone")} />
        </div>
        {message && <Notice tone={message.tone}>{message.text}</Notice>}
        <button className="btn btn-pine w-full" disabled={busy}>{busy ? "Generando…" : "Generar mi billete"}</button>
      </form>
      <p className="mt-6 text-sm text-ink-soft">¿Algún problema? <a className="underline" href={waLink(TEAM_NUMBER, "¡Hola! He pagado pero no puedo generar mi billete.")}>Escribe al equipo de reservas</a>.</p>
      {trip?.program && (
        <section className="mt-12">
          <p className="kicker">Hoja de ruta</p>
          <h2 className="mt-1 text-4xl font-bold uppercase">Tu día</h2>
          <div className="mt-5"><RouteStrip stops={trip.route ?? ["Barcelona", trip.boardName, "Barcelona"]} /></div>
          <Program steps={trip.program} />
          <p className="mt-4 text-xs text-ink-soft">Horarios aproximados: pueden variar según el tráfico y la meteorología.</p>
        </section>
      )}
    </Page>
    </>
  );
}
