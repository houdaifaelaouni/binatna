import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { savedPasses } from "../lib/storage";
import { dateTime } from "../lib/format";
import { Page } from "../components/Layout";

export default function PassLookup() {
  const [code, setCode] = useState("");
  const navigate = useNavigate();
  const saved = savedPasses();
  return (
    <Page narrow>
      <p className="kicker">Billete</p>
      <h1 className="mt-2 text-5xl font-bold uppercase">Busca tu billete</h1>
      <form className="mt-6 flex gap-2" onSubmit={(e) => { e.preventDefault(); const c = code.replace(/[^a-z0-9]/gi, "").toUpperCase(); if (c) navigate(`/pass/${c}`); }}>
        <label htmlFor="code" className="sr-only">Código del billete</label>
        <input id="code" className="field font-mono uppercase tracking-widest" placeholder="Código de 10 caracteres" value={code} onChange={(e) => setCode(e.target.value)} />
        <button className="btn btn-pine">Abrir</button>
      </form>
      <p className="mt-3 text-sm text-ink-soft">¿Aún no tienes código? <Link className="underline" to="/generate-pass">Genera tu billete</Link>.</p>

      <h2 className="mt-10 text-3xl font-bold uppercase">Guardados en este dispositivo</h2>
      {saved.length === 0 ? (
        <p className="mt-2 text-ink-soft">Los billetes que abras aquí se guardan en este móvil.</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {saved.map((p) => (
            <li key={p.code}>
              <Link to={`/pass/${p.code}`} className="ticket !flex-row items-center hover:ring-2 hover:ring-amber">
                <span className="flex-1 p-4">
                  <span className="block font-semibold">{p.tripTitle}</span>
                  <span className="text-sm text-ink-soft">{p.passenger} · <span className="font-mono">{p.code}</span>{p.demo ? " · demo" : ""}</span>
                </span>
                <span className="hidden px-4 text-xs text-ink-soft sm:block">{dateTime(p.savedAt)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Page>
  );
}
