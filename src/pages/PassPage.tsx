import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, ApiError } from "../lib/api";
import { findDemoPass, savePass } from "../lib/storage";
import { getTrip } from "../data/trips";
import PassCard, { type PassView } from "../components/PassCard";
import { Notice, Page } from "../components/Layout";

export default function PassPage() {
  const { code = "" } = useParams();
  const [pass, setPass] = useState<PassView | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const c = code.toUpperCase();
    setPass(null);
    setError("");
    const fromDemo = () => {
      const demo = findDemoPass(c);
      if (!demo) return false;
      const trip = getTrip(demo.booking.tripId);
      const view: PassView = {
        code: c, seat: demo.seat, places: demo.booking.places,
        passenger: demo.seat === 1 ? demo.booking.name : `${demo.booking.name} +${demo.seat - 1}`,
        tripId: demo.booking.tripId, tripTitle: trip?.title ?? demo.booking.tripId, requestId: demo.booking.id,
        boardedAt: null, valid: false, demo: true,
      };
      setPass(view);
      return true;
    };
    api.getPass(c)
      .then((p) => {
        setPass({ ...p });
        savePass({ code: p.code, tripTitle: p.tripTitle, passenger: p.passenger });
      })
      .catch((e) => {
        if (fromDemo()) return;
        setError(e instanceof ApiError && e.status === 404 ? "No existe ningún billete con ese código." : "No hemos podido conectar con el sistema de reservas. Inténtalo de nuevo con conexión.");
      });
  }, [code]);

  if (error) return <Page narrow><Notice tone="error">{error}</Notice><p className="mt-4"><Link className="underline" to="/pass">Buscar otro billete</Link></p></Page>;
  if (!pass) return <Page narrow><p className="text-ink-soft">Cargando billete…</p></Page>;
  return (
    <Page narrow>
      <PassCard pass={pass} />
      <div className="mt-6 flex justify-center gap-3 print:hidden">
        <button type="button" className="btn btn-ghost" onClick={() => window.print()}>Imprimir</button>
        <Link to="/pass" className="btn btn-ghost">Todos mis billetes</Link>
      </div>
    </Page>
  );
}
