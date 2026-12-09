import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api, type BookingRequest } from "../lib/api";
import { savePass } from "../lib/storage";
import { TEAM_NUMBER, waLink } from "../lib/whatsapp";
import { Notice, Page } from "../components/Layout";

// Stripe Checkout sends the customer here after paying. The server asks Stripe for the session,
// issues one QR pass per place and emails them; this page shows them.
export default function PaidPage() {
  const [params] = useSearchParams();
  const ref = (params.get("r") || "").toUpperCase();
  const sessionId = params.get("session_id") || "";
  const [req, setReq] = useState<BookingRequest | null>(null);
  const [state, setState] = useState<"checking" | "waiting" | "error">("checking");
  const tries = useRef(0);

  useEffect(() => {
    let timer: number | undefined;
    let stop = false;
    async function check() {
      try {
        const r = await api.confirmPayment(ref, sessionId);
        if (stop) return;
        if (r.status === "paid" && r.passes.length) {
          r.passes.forEach((p) => savePass({ code: p.code, tripTitle: r.tripTitle, passenger: p.passenger }));
          setReq(r);
          return;
        }
        throw new Error("pending");
      } catch {
        if (stop) return;
        if (tries.current++ < 10) {
          setState("waiting");
          timer = window.setTimeout(check, 3000);
        } else setState("error");
      }
    }
    if (ref && sessionId) check();
    else setState("error");
    return () => { stop = true; window.clearTimeout(timer); };
  }, [ref, sessionId]);

  if (req) {
    return (
      <Page narrow>
        <p className="kicker">Pagado · {req.id}</p>
        <h1 className="mt-2 text-5xl font-bold uppercase">¡Reserva confirmada!</h1>
        <p className="mt-2 text-ink-soft">{req.tripTitle}. Un billete por pasajero: comparte cada uno con la persona que viaja. También te los hemos enviado por email.</p>
        <ul className="mt-6 space-y-3">
          {req.passes.map((p) => (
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

  return (
    <Page narrow>
      <p className="kicker">Pago · {ref || "—"}</p>
      <h1 className="mt-2 text-5xl font-bold uppercase">{state === "error" ? "Estamos comprobando tu pago" : "Confirmando tu pago…"}</h1>
      <div className="mt-6">
        {state === "error" ? (
          <Notice tone="warn">Todavía no hemos recibido la confirmación de Stripe. Si has pagado, escríbenos con tu referencia {ref} y te enviamos el billete.</Notice>
        ) : (
          <Notice tone="info">Un momento, estamos generando tus billetes…</Notice>
        )}
      </div>
      {state === "error" && <a className="btn btn-wa mt-4 w-full" href={waLink(TEAM_NUMBER, `¡Hola! He pagado la reserva ${ref} pero no veo mi billete.`)}>Escribir por WhatsApp</a>}
    </Page>
  );
}
