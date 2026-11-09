import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api, ApiError, type BookingRequest } from "../lib/api";
import { MAX_PLACES, TRIPS } from "../data/trips";
import { savePass } from "../lib/storage";
import { TEAM_NUMBER, waLink } from "../lib/whatsapp";
import { Notice, Page } from "../components/Layout";

// Stripe sends the customer here after paying (with ?session_id=…). They fill in their details
// and the server turns the confirmed payment into one QR pass per place paid.
export default function GeneratePass() {
  const [params] = useSearchParams();
  const sessionId = params.get("session_id") || "";
  const [form, setForm] = useState({ tripId: params.get("trip") || "", places: "1", name: "", email: "", phone: "" });
  // Without a Stripe webhook the server trusts the form, so the customer says how many places they paid for.
  const [askPlaces, setAskPlaces] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: "info" | "warn" | "error"; text: string } | null>(null);
  const [result, setResult] = useState<BookingRequest | null>(null);
  const tries = useRef(0);
  const timer = useRef<number>();
  const navigate = useNavigate();

  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => { api.health().then((h) => setAskPlaces(!h.webhookConfigured)).catch(() => {}); }, []);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [k]: e.target.value });

  async function submit(isRetry = false) {
    if (!isRetry) tries.current = 0;
    setBusy(true);
    setErrors({});
    if (!isRetry) setMessage(null);
    try {
      const r = await api.claimPasses({ ...form, places: Number(form.places), sessionId: sessionId || undefined });
      r.passes.forEach((p) => savePass({ code: p.code, tripTitle: r.tripTitle, passenger: p.passenger }));
      if (r.passes.length === 1) return navigate(`/pass/${r.passes[0].code}`);
      setResult(r);
    } catch (e) {
      const body = e instanceof ApiError ? e.body : null;
      if (body?.error === "pending" && tries.current++ < 10) {
        setMessage({ tone: "info", text: "Waiting for Stripe to confirm your payment…" });
        timer.current = window.setTimeout(() => submit(true), 3000);
      } else if (body?.error === "pending") {
        setMessage({ tone: "warn", text: "We have not received your payment from Stripe yet. If you have just paid, try again in a minute, using the same email as on the payment page." });
      } else if (body?.errors) {
        setErrors(body.errors);
      } else {
        setMessage({ tone: "error", text: body?.message || "We could not reach the booking system. Please try again." });
      }
    } finally {
      setBusy(false);
    }
  }

  if (result) {
    return (
      <Page narrow>
        <p className="kicker">Paid · {result.id}</p>
        <h1 className="mt-2 text-5xl font-bold uppercase">Your boarding passes</h1>
        <p className="mt-2 text-ink-soft">{result.tripTitle}. One pass per passenger: share each one with the person travelling.</p>
        <ul className="mt-6 space-y-3">
          {result.passes.map((p) => (
            <li key={p.code}>
              <Link to={`/pass/${p.code}`} className="ticket items-center !flex-row hover:ring-2 hover:ring-amber">
                <span className="flex-1 p-4"><span className="block font-semibold">{p.passenger}</span><span className="font-mono text-sm text-ink-soft">{p.code}</span></span>
                <span className="px-5 font-display text-lg font-semibold uppercase text-pine">Open →</span>
              </Link>
            </li>
          ))}
        </ul>
      </Page>
    );
  }

  const err = (k: string) => errors[k] && <p className="mt-1 text-sm text-rust">{errors[k]}</p>;

  return (
    <Page narrow>
      <p className="kicker">After payment</p>
      <h1 className="mt-2 text-5xl font-bold uppercase">Get your boarding pass</h1>
      <p className="mt-3 text-ink-soft">
        {sessionId ? "Thanks for paying! " : ""}Fill in your details and we'll create your QR boarding pass.
      </p>
      <form className="mt-6 space-y-4 rounded-xl bg-card p-6 shadow-sm" onSubmit={(e) => { e.preventDefault(); submit(); }} noValidate>
        <div>
          <label htmlFor="trip" className="label">Trip</label>
          <select id="trip" className="field" value={form.tripId} onChange={set("tripId")} required>
            <option value="">Choose your trip</option>
            {TRIPS.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
          </select>
          {err("tripId")}
        </div>
        {askPlaces && (
          <div>
            <label htmlFor="places" className="label">Number of places</label>
            <select id="places" className="field" value={form.places} onChange={set("places")}>
              {Array.from({ length: MAX_PLACES }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}</option>)}
            </select>
            {err("places")}
          </div>
        )}
        <div>
          <label htmlFor="name" className="label">Full name</label>
          <input id="name" className="field" autoComplete="name" value={form.name} onChange={set("name")} required />
          {err("name")}
        </div>
        <div>
          <label htmlFor="email" className="label">Email</label>
          <input id="email" type="email" className="field" autoComplete="email" value={form.email} onChange={set("email")} required />
          {err("email")}
        </div>
        <div>
          <label htmlFor="phone" className="label">WhatsApp number <span className="normal-case tracking-normal">(optional)</span></label>
          <input id="phone" type="tel" className="field" autoComplete="tel" placeholder="+34 600 123 456" value={form.phone} onChange={set("phone")} />
        </div>
        {message && <Notice tone={message.tone}>{message.text}</Notice>}
        <button className="btn btn-pine w-full" disabled={busy}>{busy ? "Checking your payment…" : "Generate my pass"}</button>
      </form>
      <p className="mt-6 text-sm text-ink-soft">Trouble? <a className="underline" href={waLink(TEAM_NUMBER, "Hola! I paid but can't generate my pass.")}>Message the booking team</a>.</p>
    </Page>
  );
}
