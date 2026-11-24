import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, ApiError, type Integration } from "../lib/api";
import { dateTime } from "../lib/format";
import { Notice, Page } from "../components/Layout";

const SOURCE_LABEL = { db: "Guardada aquí", env: "Viene de una variable de entorno" } as const;

// Staff-only: writes the server-side keys the app reads (see server/integrations.mjs).
// Values go in and never come back out — the API only reports whether one is set and where it lives.
export default function Integrations() {
  const [state, setState] = useState<"loading" | "login" | "ready">("loading");
  const [items, setItems] = useState<Integration[]>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  const load = useCallback(async () => {
    try {
      const { integrations } = await api.integrations();
      setItems(integrations);
      setState("ready");
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) setState("login");
      else setMessage({ tone: "error", text: "No se puede conectar con el servidor." });
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function save(name: string, value: string) {
    setBusy(name);
    setMessage(null);
    try {
      const { integrations } = await api.setIntegration(name, value);
      setItems(integrations);
      setDrafts((d) => ({ ...d, [name]: "" }));
      setMessage({ tone: "ok", text: value.trim() ? "Clave guardada: se usa en la próxima petición, sin desplegar." : "Clave borrada." });
    } catch (e) {
      setMessage({ tone: "error", text: e instanceof ApiError ? e.body?.message || "No se ha podido guardar." : "No se ha podido guardar." });
    } finally {
      setBusy("");
    }
  }

  if (state === "login") {
    return (
      <Page narrow>
        <p className="kicker">Personal</p>
        <h1 className="mt-2 text-5xl font-bold uppercase">Integraciones</h1>
        <div className="mt-6">
          <Notice tone="warn">
            Entra primero en el <Link className="underline" to="/dashboard">panel de reservas</Link> con el PIN del personal: esta página guarda claves del servidor.
          </Notice>
        </div>
      </Page>
    );
  }

  if (state === "loading") {
    return <Page narrow>{message ? <Notice tone="error">{message.text}</Notice> : <p className="text-ink-soft">Cargando…</p>}</Page>;
  }

  return (
    <Page narrow>
      <p className="kicker">Personal</p>
      <h1 className="mt-2 text-5xl font-bold uppercase">Integraciones</h1>
      <p className="mt-2 text-ink-soft">
        <Link className="underline" to="/dashboard">Volver al panel de reservas</Link>
      </p>

      <div className="mt-6">
        <Notice tone="info">
          Lo que guardes aquí se aplica en la siguiente petición, sin volver a desplegar, y gana sobre la variable de entorno del mismo nombre. Los valores se quedan en la base de datos del proyecto y no se vuelven a mostrar.
        </Notice>
      </div>

      {message && <div className="mt-4"><Notice tone={message.tone === "ok" ? "ok" : "error"}>{message.text}</Notice></div>}

      {items.map((i) => {
        const draft = drafts[i.name] ?? "";
        return (
          <section key={i.name} className="mt-6 rounded-xl bg-card p-5 ring-1 ring-line">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-2xl font-bold uppercase">{i.label}</h2>
              <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${i.configured ? "bg-pine text-paper" : "bg-amber/25 text-ink"}`}>
                {i.configured ? (i.source ? SOURCE_LABEL[i.source] : "Configurada") : "Sin configurar"}
              </span>
            </div>
            <p className="mt-2 text-sm text-ink-soft">{i.help}</p>

            <form
              className="mt-4 flex flex-wrap gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                save(i.name, draft);
              }}
            >
              <label htmlFor={`k-${i.name}`} className="sr-only">{i.label}</label>
              <input
                id={`k-${i.name}`}
                type={i.secret ? "password" : "text"}
                autoComplete="off"
                spellCheck={false}
                className="field min-w-0 flex-1 font-mono text-sm"
                placeholder={i.configured ? "•••••••• (guardada)" : "Pega el valor"}
                value={draft}
                onChange={(e) => setDrafts((d) => ({ ...d, [i.name]: e.target.value }))}
              />
              <button className="btn btn-pine" disabled={busy === i.name || !draft.trim()}>
                {busy === i.name ? "Guardando…" : "Guardar"}
              </button>
              {i.source === "db" && (
                <button type="button" className="btn btn-ghost" disabled={busy === i.name} onClick={() => save(i.name, "")}>
                  Quitar
                </button>
              )}
            </form>

            <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-ink-soft">
              <span className="font-mono">{i.name}</span>
              {i.url && <a className="underline" href={i.url} target="_blank" rel="noopener noreferrer">Abrir el proveedor</a>}
              {i.updatedAt && <span>Actualizada {dateTime(i.updatedAt)}</span>}
            </div>
          </section>
        );
      })}

      <p className="mt-8 text-sm text-ink-soft">
        ¿Falta una integración? Se añade con una línea en <code className="font-mono">server/integrations.mjs</code>. Las claves que empiezan por <code className="font-mono">VITE_</code> se compilan dentro del navegador y por eso no se pueden poner aquí.
      </p>
    </Page>
  );
}
