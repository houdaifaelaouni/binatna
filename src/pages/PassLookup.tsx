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
      <p className="kicker">Boarding pass</p>
      <h1 className="mt-2 text-5xl font-bold uppercase">Find your pass</h1>
      <form className="mt-6 flex gap-2" onSubmit={(e) => { e.preventDefault(); const c = code.replace(/[^a-z0-9]/gi, "").toUpperCase(); if (c) navigate(`/pass/${c}`); }}>
        <label htmlFor="code" className="sr-only">Pass code</label>
        <input id="code" className="field font-mono uppercase tracking-widest" placeholder="10-character code" value={code} onChange={(e) => setCode(e.target.value)} />
        <button className="btn btn-pine">Open</button>
      </form>
      <p className="mt-3 text-sm text-ink-soft">No code yet? <Link className="underline" to="/generate-pass">Get it with your email and reference</Link>.</p>

      <h2 className="mt-10 text-3xl font-bold uppercase">Saved on this device</h2>
      {saved.length === 0 ? (
        <p className="mt-2 text-ink-soft">Passes you open here are remembered on this phone.</p>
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
