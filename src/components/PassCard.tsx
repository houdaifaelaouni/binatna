import QR from "./QR";
import { getTrip, departureDate } from "../data/trips";
import { longDate, dateTime } from "../lib/format";

export type PassView = {
  code: string;
  seat: number;
  places: number;
  passenger: string;
  tripId: string;
  tripTitle: string;
  requestId: string;
  boardedAt: string | null;
  valid: boolean;
  demo?: boolean;
};

export default function PassCard({ pass }: { pass: PassView }) {
  const trip = getTrip(pass.tripId);
  const verifyUrl = `${window.location.origin}/verify/${pass.code}`;
  return (
    <article className="mx-auto max-w-md overflow-hidden rounded-xl bg-card shadow-[0_12px_40px_-16px_rgba(27,33,28,0.45)]">
      <header className="bg-pine px-6 py-5 text-paper">
        <div className="flex items-center justify-between">
          <span className="font-display text-sm font-semibold uppercase tracking-[0.25em] text-amber">Billete de embarque</span>
          <span className="font-mono text-xs opacity-80">{pass.requestId}</span>
        </div>
        <h1 className="mt-2 text-3xl font-bold uppercase">{pass.tripTitle}</h1>
        {trip && <p className="mt-1 text-sm text-paper/80">{longDate(departureDate(trip))} · salida {trip.departTime}</p>}
      </header>
      <div className="grid grid-cols-2 gap-4 px-6 py-5 text-sm">
        <div><p className="label">Pasajero</p><p className="text-lg font-semibold">{pass.passenger}</p></div>
        <div><p className="label">Plaza</p><p className="text-lg font-semibold">{pass.seat} de {pass.places}</p></div>
        {trip && (
          <>
            <div className="col-span-2"><p className="label">Punto de encuentro</p><p className="font-medium">{trip.meetingPoint}</p></div>
            <div><p className="label">Embarque antes de</p><p className="font-medium">{subtractMinutes(trip.departTime, 15)}</p></div>
            <div><p className="label">Regreso hacia</p><p className="font-medium">{trip.returnTime}</p></div>
          </>
        )}
      </div>
      <div className="perf-h border-t-2 border-dashed border-line px-6 pb-6 pt-6 text-center">
        <div className="mx-auto w-fit rounded-lg bg-card p-2 ring-1 ring-line">
          <QR value={verifyUrl} size={208} label={`Código QR del billete ${pass.code}`} />
        </div>
        <p className="mt-3 font-mono text-xl tracking-[0.2em]">{pass.code}</p>
        {pass.demo && <p className="mt-2 text-xs font-semibold uppercase text-rust">Billete de prueba · no válido para viajar</p>}
        {!pass.valid && !pass.demo && <p className="mt-2 text-sm font-semibold text-rust">Esta reserva no está pagada del todo. Contacta con el equipo de reservas.</p>}
        {pass.boardedAt && <p className="mt-2 text-sm font-semibold text-pine">Embarcado {dateTime(pass.boardedAt)}</p>}
        <p className="mt-3 text-xs text-ink-soft">Enseña este código al conductor. Un escaneo por pasajero.</p>
      </div>
    </article>
  );
}

function subtractMinutes(hhmm: string, mins: number) {
  const [h, m] = hhmm.split(":").map(Number);
  const t = h * 60 + m - mins;
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
}
