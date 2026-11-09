import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, ApiError, type PassDetails } from "../lib/api";
import { getTrip, departureDate } from "../data/trips";
import { dateTime, longDate } from "../lib/format";
import { driverPin, setDriverPin } from "../lib/storage";
import { Page } from "../components/Layout";

type Outcome = { tone: "ok" | "error" | "warn"; title: string; detail?: string } | null;

export default function Verify() {
  const { code = "" } = useParams();
  const [pass, setPass] = useState<PassDetails | null>(null);
  const [loadError, setLoadError] = useState("");
  const [pin, setPin] = useState(driverPin());
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<Outcome>(null);

  useEffect(() => {
    setPass(null);
    setOutcome(null);
    api.getPass(code.toUpperCase()).then(setPass).catch((e) => setLoadError(e instanceof ApiError && e.status === 404 ? "Unknown pass" : "Cannot reach the booking system"));
  }, [code]);

  async function board(e: React.FormEvent) {
    e.preventDefault();
    if (!pass) return;
    setBusy(true);
    try {
      const r = await api.board(pass.code, pin);
      setDriverPin(pin);
      setPass({ ...pass, boardedAt: r.boardedAt });
      setOutcome({ tone: "ok", title: "Boarded", detail: `${pass.passenger} · ${dateTime(r.boardedAt)}` });
    } catch (err) {
      const b = err instanceof ApiError ? err.body : null;
      if (b?.error === "already_boarded") {
        setDriverPin(pin);
        setPass({ ...pass, boardedAt: b.boardedAt });
        setOutcome({ tone: "error", title: "Already used", detail: `This pass boarded at ${dateTime(b.boardedAt)}. Do not let it board again.` });
      } else if (b?.error === "wrong_pin") setOutcome({ tone: "warn", title: "Wrong PIN" });
      else if (b?.error === "not_paid") setOutcome({ tone: "error", title: "Not paid", detail: "This booking is not fully paid." });
      else if (b?.error === "staff_pin_not_configured") setOutcome({ tone: "warn", title: "Boarding is disabled", detail: "STAFF_PIN is not set on the server." });
      else setOutcome({ tone: "warn", title: "Could not reach the server", detail: "Try again." });
    } finally {
      setBusy(false);
    }
  }

  if (loadError) {
    return (
      <Page narrow>
        <div className="rounded-xl bg-rust p-8 text-center text-paper"><p className="font-display text-5xl font-bold uppercase">{loadError}</p><p className="mt-2 font-mono">{code}</p></div>
        <Link to="/scan" className="btn btn-pine mt-6 w-full">Scan next</Link>
      </Page>
    );
  }
  if (!pass) return <Page narrow><p className="text-ink-soft">Checking {code}…</p></Page>;

  const trip = getTrip(pass.tripId);
  const banner = outcome ?? (
    !pass.valid ? { tone: "error" as const, title: "Not paid" }
    : pass.boardedAt ? { tone: "error" as const, title: "Already used", detail: `Boarded ${dateTime(pass.boardedAt)}` }
    : { tone: "ok" as const, title: "Valid pass" }
  );
  const colors = { ok: "bg-pine text-paper", error: "bg-rust text-paper", warn: "bg-amber text-ink" };

  return (
    <Page narrow>
      <div className={`rounded-xl p-8 text-center ${colors[banner.tone]}`} role="status">
        <p className="font-display text-6xl font-bold uppercase">{banner.title}</p>
        {banner.detail && <p className="mt-2">{banner.detail}</p>}
      </div>
      <dl className="mt-6 grid grid-cols-2 gap-4 rounded-lg border-2 border-line bg-card p-5">
        <div className="col-span-2"><dt className="label">Passenger</dt><dd className="text-2xl font-semibold">{pass.passenger}</dd></div>
        <div className="col-span-2"><dt className="label">Trip</dt><dd className="font-semibold">{pass.tripTitle}{trip && ` · ${longDate(departureDate(trip))}`}</dd></div>
        <div><dt className="label">Place</dt><dd className="font-semibold">{pass.seat} of {pass.places}</dd></div>
        <div><dt className="label">Code</dt><dd className="font-mono">{pass.code}</dd></div>
      </dl>
      {pass.valid && !pass.boardedAt && (
        <form onSubmit={board} className="mt-6 space-y-3">
          <label htmlFor="pin" className="label">Staff PIN</label>
          <input id="pin" type="password" inputMode="numeric" autoComplete="off" className="field text-2xl tracking-[0.4em]" value={pin} onChange={(e) => setPin(e.target.value)} required />
          <button className="btn btn-primary w-full !py-4 !text-2xl" disabled={busy || !pin}>{busy ? "Checking…" : "Confirm boarding"}</button>
        </form>
      )}
      <Link to="/scan" className="btn btn-ghost mt-6 w-full">Scan next</Link>
    </Page>
  );
}
