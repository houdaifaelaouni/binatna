import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api, ApiError, type StaffRequest } from "../lib/api";
import { TRIPS, departureDate, getTrip } from "../data/trips";
import { dateTime, euros, shortDate } from "../lib/format";
import { Notice, Page } from "../components/Layout";

const STATUS = {
  awaiting_payment: { label: "Awaiting payment", cls: "bg-amber/25 text-ink" },
  paid: { label: "Paid", cls: "bg-pine text-paper" },
  underpaid: { label: "Underpaid", cls: "bg-rust text-paper" },
} as const;

export default function Dashboard() {
  const [state, setState] = useState<"loading" | "login" | "ready" | "disabled">("loading");
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [requests, setRequests] = useState<StaffRequest[]>([]);
  const [filter, setFilter] = useState<"all" | keyof typeof STATUS>("all");
  const [view, setView] = useState<"passes" | "requests">("passes");
  const [query, setQuery] = useState("");

  const load = useCallback(async () => {
    try {
      const { requests } = await api.staffRequests();
      setRequests(requests);
      setState("ready");
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) setState("login");
      else setError("Cannot reach the API.");
    }
  }, []);

  useEffect(() => {
    api.staffSession()
      .then((s) => (!s.staffPinConfigured ? setState("disabled") : s.authenticated ? load() : setState("login")))
      .catch(() => setError("Cannot reach the API. Is `npm run api` running?"));
  }, [load]);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await api.staffLogin(pin);
      setPin("");
      await load();
    } catch (err) {
      setError(err instanceof ApiError && err.status === 429 ? "Too many wrong PINs. Wait 10 minutes and try again." : "Wrong PIN.");
    }
  }

  async function logout() {
    await api.staffLogout().catch(() => {});
    setRequests([]);
    setState("login");
  }

  const groups = useMemo(() => {
    const shown = requests.filter((r) => filter === "all" || r.status === filter);
    return TRIPS.map((t) => ({ trip: t, items: shown.filter((r) => r.tripId === t.id) }))
      .concat([{ trip: null as any, items: shown.filter((r) => !getTrip(r.tripId)) }])
      .filter((g) => g.items.length);
  }, [requests, filter]);

  const totals = useMemo(() => ({
    paid: requests.filter((r) => r.status === "paid").reduce((s, r) => s + (r.paidCents ?? 0), 0),
    outstanding: requests.filter((r) => r.status !== "paid").reduce((s, r) => s + r.amountCents, 0),
    passes: requests.reduce((s, r) => s + r.passes.length, 0),
    boarded: requests.reduce((s, r) => s + r.passes.filter((p) => p.boardedAt).length, 0),
  }), [requests]);

  const passes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return requests
      .flatMap((r) => r.passes.map((p) => ({ ...p, ref: r.id, tripId: r.tripId, tripTitle: r.tripTitle, paid: r.status === "paid" })))
      .filter((p) => !q || [p.code, p.passenger, p.ref, p.tripTitle].some((v) => v.toLowerCase().includes(q)))
      .sort((a, b) => (b.issuedAt || "").localeCompare(a.issuedAt || ""));
  }, [requests, query]);

  if (state === "disabled") return <Page narrow><Notice tone="warn">The booking desk is disabled because STAFF_PIN is not set on the server.</Notice></Page>;
  if (state === "loading") return <Page narrow>{error ? <Notice tone="error">{error}</Notice> : <p className="text-ink-soft">Loading…</p>}</Page>;
  if (state === "login") {
    return (
      <Page narrow>
        <p className="kicker">Staff</p>
        <h1 className="mt-2 text-5xl font-bold uppercase">Booking desk</h1>
        <form onSubmit={login} className="mt-6 max-w-sm space-y-3">
          <label htmlFor="pin" className="label">Staff PIN</label>
          <input id="pin" type="password" inputMode="numeric" autoComplete="current-password" className="field text-2xl tracking-[0.4em]" value={pin} onChange={(e) => setPin(e.target.value)} required />
          {error && <Notice tone="error">{error}</Notice>}
          <button className="btn btn-pine w-full">Sign in</button>
        </form>
      </Page>
    );
  }

  return (
    <Page>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="kicker">Staff</p>
          <h1 className="mt-2 text-5xl font-bold uppercase">Booking desk</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link className="btn btn-pine !py-2" to="/scan">Scan a pass</Link>
          <button className="btn btn-ghost !py-2" onClick={load}>Refresh</button>
          <button className="btn btn-ghost !py-2" onClick={logout}>Sign out</button>
        </div>
      </div>

      <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[["Paid", euros(totals.paid)], ["Outstanding", euros(totals.outstanding)], ["Passes issued", totals.passes], ["Boarded", totals.boarded]].map(([k, v]) => (
          <div key={k} className="rounded-lg bg-card p-4 ring-1 ring-line"><dt className="label">{k}</dt><dd className="font-display text-4xl font-bold">{v}</dd></div>
        ))}
      </dl>

      <div className="mt-8 flex gap-2 border-b-2 border-line" role="tablist">
        {(["passes", "requests"] as const).map((v) => (
          <button key={v} role="tab" aria-selected={view === v} onClick={() => setView(v)} className={`-mb-0.5 border-b-4 px-4 py-2 font-display text-xl font-semibold uppercase ${view === v ? "border-amber text-ink" : "border-transparent text-ink-soft"}`}>
            {v === "passes" ? `Passes (${totals.passes})` : `Requests (${requests.length})`}
          </button>
        ))}
      </div>

      {view === "passes" && (
        <section className="mt-6">
          <label htmlFor="q" className="label">Search passes</label>
          <input id="q" className="field max-w-md" placeholder="Code, name, reference or trip" value={query} onChange={(e) => setQuery(e.target.value)} />
          {passes.length === 0 ? (
            <p className="mt-6 text-ink-soft">{query ? "No pass matches that search." : "No passes generated yet. They appear here as soon as a customer pays."}</p>
          ) : (
            <div className="mt-4 overflow-x-auto rounded-lg ring-1 ring-line">
              <table className="w-full min-w-[640px] bg-card text-left text-sm">
                <thead className="bg-paper-deep text-xs uppercase tracking-wider text-ink-soft">
                  <tr><th className="p-3">Pass</th><th className="p-3">Passenger</th><th className="p-3">Trip</th><th className="p-3">Issued</th><th className="p-3">Status</th><th className="p-3"></th></tr>
                </thead>
                <tbody>
                  {passes.map((p) => (
                    <tr key={p.code} className="border-t border-line">
                      <td className="p-3 font-mono">{p.code}<div className="text-xs text-ink-soft">{p.ref}</div></td>
                      <td className="p-3 font-semibold">{p.passenger}</td>
                      <td className="p-3">{p.tripTitle}{getTrip(p.tripId) && <div className="text-xs text-ink-soft">{shortDate(departureDate(getTrip(p.tripId)!))}</div>}</td>
                      <td className="p-3 text-xs">{p.issuedAt ? dateTime(p.issuedAt) : "—"}</td>
                      <td className="p-3">
                        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${p.boardedAt ? "bg-pine text-paper" : "bg-amber/25 text-ink"}`}>{p.boardedAt ? `Boarded ${dateTime(p.boardedAt)}` : "Not boarded"}</span>
                      </td>
                      <td className="p-3 text-right"><Link className="btn btn-ghost !px-3 !py-1 !text-sm" to={`/verify/${p.code}`}>{p.boardedAt ? "View" : "Check in"}</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {view === "requests" && <>
      <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Filter by status">
        {(["all", "awaiting_payment", "paid", "underpaid"] as const).map((f) => (
          <button key={f} onClick={() => setFilter(f)} aria-pressed={filter === f} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${filter === f ? "bg-ink text-paper" : "bg-paper-deep text-ink"}`}>
            {f === "all" ? "All" : STATUS[f].label}
          </button>
        ))}
      </div>

      {groups.length === 0 && <p className="mt-8 text-ink-soft">No requests yet.</p>}
      {groups.map(({ trip, items }) => (
        <section key={trip?.id ?? "other"} className="mt-8">
          <h2 className="text-3xl font-bold uppercase">{trip ? `${trip.title} · ${shortDate(departureDate(trip))}` : "Other"}</h2>
          <div className="mt-3 overflow-x-auto rounded-lg ring-1 ring-line">
            <table className="w-full min-w-[720px] bg-card text-left text-sm">
              <thead className="bg-paper-deep text-xs uppercase tracking-wider text-ink-soft">
                <tr><th className="p-3">Ref</th><th className="p-3">Customer</th><th className="p-3">Places</th><th className="p-3">Quote</th><th className="p-3">Paid</th><th className="p-3">Status</th><th className="p-3">Passes</th></tr>
              </thead>
              <tbody>
                {items.map((r) => (
                  <tr key={r.id} className="border-t border-line align-top">
                    <td className="p-3 font-mono"><Link className="underline" to={`/staff?r=${r.id}`}>{r.id}</Link><div className="text-xs text-ink-soft">{dateTime(r.createdAt)}</div></td>
                    <td className="p-3"><div className="font-semibold">{r.name}</div><div className="text-xs text-ink-soft">{r.email}<br />{r.phone}</div></td>
                    <td className="p-3">{r.places}</td>
                    <td className="p-3">{euros(r.amountCents)}</td>
                    <td className="p-3">{r.paidCents != null ? euros(r.paidCents) : "—"}</td>
                    <td className="p-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS[r.status].cls}`}>{STATUS[r.status].label}</span></td>
                    <td className="p-3">
                      {r.passes.length === 0 ? "—" : (
                        <ul className="space-y-1">
                          {r.passes.map((p) => (
                            <li key={p.code} className="whitespace-nowrap">
                              <Link className="font-mono underline" to={`/verify/${p.code}`}>{p.code}</Link> {p.passenger}
                              <span className={`ml-1 text-xs ${p.boardedAt ? "text-pine font-semibold" : "text-ink-soft"}`}>{p.boardedAt ? `✓ ${dateTime(p.boardedAt)}` : "not boarded"}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
      </>}
    </Page>
  );
}
