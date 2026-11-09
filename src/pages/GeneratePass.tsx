import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api, ApiError, type BookingRequest } from "../lib/api";
import { savePass } from "../lib/storage";
import { euros } from "../lib/format";
import { TEAM_NUMBER, waLink } from "../lib/whatsapp";
import { Notice, Page } from "../components/Layout";

export default function GeneratePass() {
  const [params] = useSearchParams();
  const sessionId = params.get("session_id") || "";
  const [email, setEmail] = useState("");
  const [reference, setReference] = useState(params.get("ref") || "");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: "info" | "warn" | "error"; text: string } | null>(null);
  const [result, setResult] = useState<BookingRequest | null>(null);
  const tries = useRef(0);
  const timer = useRef<number>();
  const navigate = useNavigate();

  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function lookup(isRetry = false) {
    if (!isRetry) tries.current = 0;
    setBusy(true);
    setMessage(null);
    try {
      const r = await api.lookup({ email, reference: reference.trim() || undefined, sessionId: sessionId || undefined });
      if (r.status === "paid" && r.passes.length) {
        r.passes.forEach((p) => savePass({ code: p.code, tripTitle: r.tripTitle, passenger: p.passenger }));
        if (r.passes.length === 1) return navigate(`/pass/${r.passes[0].code}`);
        setResult(r);
      } else if (r.status === "underpaid") {
        setMessage({ tone: "error", text: `Stripe received ${euros(r.paidCents ?? 0)}, below the ${euros(r.amountCents)} total, so no pass was issued. Please message the booking team.` });
      } else if (tries.current++ < 8) {
        setMessage({ tone: "info", text: "Waiting for Stripe to confirm your payment…" });
        timer.current = window.setTimeout(() => lookup(true), 3000);
      } else {
        setMessage({ tone: "warn", text: "We have not received a payment for this booking yet. If you have just paid, try again in a minute." });
      }
    } catch (e) {
      if (e instanceof ApiError && e.body?.error === "pending" && tries.current++ < 8) {
        setMessage({ tone: "info", text: "Waiting for Stripe to confirm your payment…" });
        timer.current = window.setTimeout(() => lookup(true), 3000);
      } else {
        setMessage({ tone: "error", text: e instanceof ApiError ? e.body?.message || "No booking matches those details." : "We could not reach the booking system." });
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

  return (
    <Page narrow>
      <p className="kicker">After payment</p>
      <h1 className="mt-2 text-5xl font-bold uppercase">Get your boarding pass</h1>
      <p className="mt-3 text-ink-soft">
        {sessionId ? "Thanks for paying! Confirm the email you booked with and we'll open your pass." : "Enter the email you booked with and your booking reference (it starts with BN-)."}
      </p>
      <form className="mt-6 space-y-4 rounded-xl bg-card p-6 shadow-sm" onSubmit={(e) => { e.preventDefault(); lookup(); }}>
        <div>
          <label htmlFor="email" className="label">Email</label>
          <input id="email" type="email" required autoComplete="email" className="field" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <label htmlFor="reference" className="label">Booking reference {sessionId && <span className="normal-case tracking-normal">(if asked)</span>}</label>
          <input id="reference" className="field font-mono uppercase" placeholder="BN-XXXXXX" value={reference} onChange={(e) => setReference(e.target.value)} required={!sessionId} />
        </div>
        {message && <Notice tone={message.tone}>{message.text}</Notice>}
        <button className="btn btn-pine w-full" disabled={busy}>{busy ? "Checking…" : "Show my pass"}</button>
      </form>
      <p className="mt-6 text-sm text-ink-soft">Trouble? <a className="underline" href={waLink(TEAM_NUMBER, `Hola! I paid but can't find my pass. Ref: ${reference}`)}>Message the booking team</a>.</p>
    </Page>
  );
}
