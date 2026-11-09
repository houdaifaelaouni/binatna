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
    api.getPass(code.toUpperCase()).then(setPass).catch((e) => setLoadError(e instanceof ApiError && e.status === 404 ? "Billete desconocido" : "Sin conexión con el sistema"));
  }, [code]);

  async function board(e: React.FormEvent) {
    e.preventDefault();
    if (!pass) return;
    setBusy(true);
    try {
      const r = await api.board(pass.code, pin);
      setDriverPin(pin);
      setPass({ ...pass, boardedAt: r.boardedAt });
      setOutcome({ tone: "ok", title: "Embarcado", detail: `${pass.passenger} · ${dateTime(r.boardedAt)}` });
    } catch (err) {
      const b = err instanceof ApiError ? err.body : null;
      if (b?.error === "already_boarded") {
        setDriverPin(pin);
        setPass({ ...pass, boardedAt: b.boardedAt });
        setOutcome({ tone: "error", title: "Ya usado", detail: `Este billete ya embarcó el ${dateTime(b.boardedAt)}. No lo dejes subir otra vez.` });
      } else if (b?.error === "wrong_pin") setOutcome({ tone: "warn", title: "PIN incorrecto" });
      else if (b?.error === "not_paid") setOutcome({ tone: "error", title: "No pagado", detail: "Esta reserva no está pagada del todo." });
      else if (b?.error === "staff_pin_not_configured") setOutcome({ tone: "warn", title: "Embarque desactivado", detail: "STAFF_PIN no está configurado en el servidor." });
      else setOutcome({ tone: "warn", title: "Sin conexión con el servidor", detail: "Inténtalo de nuevo." });
    } finally {
      setBusy(false);
    }
  }

  if (loadError) {
    return (
      <Page narrow>
        <div className="rounded-xl bg-rust p-8 text-center text-paper"><p className="font-display text-5xl font-bold uppercase">{loadError}</p><p className="mt-2 font-mono">{code}</p></div>
        <Link to="/scan" className="btn btn-pine mt-6 w-full">Escanear el siguiente</Link>
      </Page>
    );
  }
  if (!pass) return <Page narrow><p className="text-ink-soft">Comprobando {code}…</p></Page>;

  const trip = getTrip(pass.tripId);
  const banner = outcome ?? (
    !pass.valid ? { tone: "error" as const, title: "No pagado" }
    : pass.boardedAt ? { tone: "error" as const, title: "Ya usado", detail: `Embarcado ${dateTime(pass.boardedAt)}` }
    : { tone: "ok" as const, title: "Billete válido" }
  );
  const colors = { ok: "bg-pine text-paper", error: "bg-rust text-paper", warn: "bg-amber text-ink" };

  return (
    <Page narrow>
      <div className={`rounded-xl p-8 text-center ${colors[banner.tone]}`} role="status">
        <p className="font-display text-6xl font-bold uppercase">{banner.title}</p>
        {banner.detail && <p className="mt-2">{banner.detail}</p>}
      </div>
      <dl className="mt-6 grid grid-cols-2 gap-4 rounded-lg border-2 border-line bg-card p-5">
        <div className="col-span-2"><dt className="label">Pasajero</dt><dd className="text-2xl font-semibold">{pass.passenger}</dd></div>
        <div className="col-span-2"><dt className="label">Excursión</dt><dd className="font-semibold">{pass.tripTitle}{trip && ` · ${longDate(departureDate(trip))}`}</dd></div>
        <div><dt className="label">Plaza</dt><dd className="font-semibold">{pass.seat} de {pass.places}</dd></div>
        <div><dt className="label">Código</dt><dd className="font-mono">{pass.code}</dd></div>
      </dl>
      {pass.valid && !pass.boardedAt && (
        <form onSubmit={board} className="mt-6 space-y-3">
          <label htmlFor="pin" className="label">PIN del personal</label>
          <input id="pin" type="password" inputMode="numeric" autoComplete="off" className="field text-2xl tracking-[0.4em]" value={pin} onChange={(e) => setPin(e.target.value)} required />
          <button className="btn btn-primary w-full !py-4 !text-2xl" disabled={busy || !pin}>{busy ? "Comprobando…" : "Confirmar embarque"}</button>
        </form>
      )}
      <Link to="/scan" className="btn btn-ghost mt-6 w-full">Escanear el siguiente</Link>
    </Page>
  );
}
