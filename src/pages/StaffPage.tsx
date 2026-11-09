import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api, type BookingRequest } from "../lib/api";
import { getTrip, departureDate, placesLeft } from "../data/trips";
import { euros, longDate } from "../lib/format";
import { decodePayload, waLink } from "../lib/whatsapp";
import { paymentLinkFor } from "../lib/payments";
import { Notice, Page } from "../components/Layout";

const STATUS: Record<string, string> = { awaiting_payment: "Awaiting payment", paid: "Paid", underpaid: "Underpaid" };

export default function StaffPage() {
  const [params, setParams] = useSearchParams();
  const payload = useMemo(() => (params.get("d") ? decodePayload(params.get("d")!) : null), [params]);
  const ref = (payload?.id || params.get("r") || "").toUpperCase();
  const [req, setReq] = useState<BookingRequest | null>(null);
  const [error, setError] = useState("");
  const [phone, setPhone] = useState(payload?.phone || "");
  const [manual, setManual] = useState("");

  useEffect(() => {
    setPhone(payload?.phone || "");
    if (!ref) return;
    setReq(null);
    setError("");
    api.getRequest(ref).then(setReq).catch(() => setError(`No request ${ref} in the system.`));
  }, [ref, payload]);

  if (!ref) {
    return (
      <Page narrow>
        <p className="kicker">Staff</p>
        <h1 className="mt-2 text-5xl font-bold uppercase">Confirmation desk</h1>
        <p className="mt-3 text-ink-soft">Open the staff link from a customer's WhatsApp message, or enter a reference.</p>
        <form className="mt-6 flex gap-2" onSubmit={(e) => { e.preventDefault(); setParams({ r: manual.trim().toUpperCase() }); }}>
          <label htmlFor="ref" className="sr-only">Reference</label>
          <input id="ref" className="field font-mono uppercase" placeholder="BN-XXXXXX" value={manual} onChange={(e) => setManual(e.target.value)} />
          <button className="btn btn-pine">Open</button>
        </form>
        <p className="mt-6 text-sm"><Link className="underline" to="/dashboard">Booking desk</Link> · <Link className="underline" to="/scan">Scanner</Link></p>
      </Page>
    );
  }

  if (error) return <Page narrow><Notice tone="error">{error}</Notice></Page>;
  if (!req) return <Page narrow><p className="text-ink-soft">Loading {ref}…</p></Page>;

  const trip = getTrip(req.tripId);
  const left = trip ? placesLeft(trip) : 0;
  const fits = req.places <= left;
  const stripeReady = !!paymentLinkFor(req.tripId);
  const origin = window.location.origin;
  const payUrl = `${origin}/pay?r=${req.id}`;
  const passUrl = `${origin}/generate-pass?ref=${req.id}`;
  const tampered = payload && (payload.places !== req.places || payload.trip !== req.tripId || payload.total !== req.amountCents);

  const message = [
    `Hola ${req.name.split(" ")[0]}! Your places are confirmed ✅`,
    ``,
    `${req.tripTitle}${trip ? `, ${longDate(departureDate(trip))} at ${trip.departTime}` : ""}`,
    `${req.places} place${req.places > 1 ? "s" : ""} · ${euros(req.amountCents)} · ref ${req.id}`,
    trip ? `Meeting point: ${trip.meetingPoint}` : null,
    ``,
    `1) Pay securely on Stripe (set the quantity to ${req.places}):`,
    payUrl,
    ``,
    `2) After paying, get your boarding pass here:`,
    passUrl,
  ].filter((l) => l !== null).join("\n");

  return (
    <Page narrow>
      <p className="kicker">Confirmation desk</p>
      <h1 className="mt-2 font-mono text-4xl">{req.id}</h1>
      <p className="mt-1 text-sm font-semibold uppercase tracking-wider text-pine">{STATUS[req.status]}</p>

      <dl className="mt-6 grid grid-cols-2 gap-4 rounded-lg border-2 border-line bg-card p-5 text-sm">
        <div className="col-span-2"><dt className="label">Trip</dt><dd className="text-lg font-semibold">{req.tripTitle}{trip && ` · ${longDate(departureDate(trip))}`}</dd></div>
        <div><dt className="label">Places</dt><dd className="text-lg font-semibold">{req.places}</dd></div>
        <div><dt className="label">Quote (server)</dt><dd className="text-lg font-semibold">{euros(req.amountCents)}</dd></div>
        <div><dt className="label">Name</dt><dd>{req.name}</dd></div>
        <div><dt className="label">Email</dt><dd className="break-all">{payload?.email || "—"}</dd></div>
      </dl>

      <div className="mt-4 space-y-3">
        {tampered && <Notice tone="warn">The WhatsApp message does not match the stored request. Trust the figures above, which come from the server.</Notice>}
        <Notice tone={fits ? "info" : "error"}>
          {fits ? `Availability: ${left} places left on this departure, ${req.places} requested.` : `Only ${left} places left, ${req.places} requested. Offer fewer places or another date.`}
        </Notice>
        {!stripeReady && <Notice tone="warn">No Stripe payment link is configured for this trip. Set VITE_STRIPE_LINK_{req.tripId.toUpperCase().replace(/-/g, "_")}.</Notice>}
        {req.status === "paid" && <Notice tone="ok">Paid {euros(req.paidCents ?? 0)}. {req.passes.length} pass{req.passes.length === 1 ? "" : "es"} issued.</Notice>}
        {req.status === "underpaid" && <Notice tone="error">Stripe received {euros(req.paidCents ?? 0)}, below the {euros(req.amountCents)} quote. No passes were issued.</Notice>}
      </div>

      {req.status === "awaiting_payment" && (
        <section className="mt-8">
          <h2 className="text-3xl font-bold uppercase">Reply to the customer</h2>
          <label htmlFor="phone" className="label mt-4">Customer WhatsApp</label>
          <input id="phone" type="tel" className="field" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+34 600 123 456" />
          <pre className="mt-4 whitespace-pre-wrap rounded-md bg-paper-deep p-4 font-sans text-sm">{message}</pre>
          <div className="mt-4 flex flex-wrap gap-3">
            <a className={`btn btn-wa ${!fits || !stripeReady || phone.replace(/\D/g, "").length < 8 ? "pointer-events-none opacity-50" : ""}`} href={waLink(phone, message)} target="_blank" rel="noopener noreferrer" aria-disabled={!fits || !stripeReady}>
              Send payment link
            </a>
            <button type="button" className="btn btn-ghost" onClick={() => navigator.clipboard?.writeText(message)}>Copy message</button>
          </div>
        </section>
      )}
    </Page>
  );
}
