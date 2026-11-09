import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api, type BookingRequest } from "../lib/api";
import { getTrip, departureDate, placesLeft } from "../data/trips";
import { euros, longDate } from "../lib/format";
import { decodePayload, waLink } from "../lib/whatsapp";
import { linkCapacity, paymentLinks, pickLink, stripeUrl } from "../lib/payments";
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
  const [sold, setSold] = useState<number | null>(null);
  const [linkIndex, setLinkIndex] = useState<number | null>(null);

  useEffect(() => {
    setPhone(payload?.phone || "");
    if (!ref) return;
    setReq(null);
    setError("");
    api.getRequest(ref)
      .then((r) => {
        setReq(r);
        setLinkIndex(null);
        api.tripSold(r.tripId).then((s) => setSold(s.paidPlaces)).catch(() => setSold(null));
      })
      .catch(() => setError(`No request ${ref} in the system.`));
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
  const links = paymentLinks(req.tripId);
  const capacity = linkCapacity(req.tripId);
  // With payment links set, availability is the link blocks minus places already paid; otherwise the sample figure.
  const left = capacity != null && sold != null ? Math.max(0, capacity - sold) : trip ? placesLeft(trip) : 0;
  const fits = req.places <= left;
  const chosen = linkIndex ?? pickLink(req.tripId, sold ?? 0);
  const stripeReady = links.length > 0;
  const payUrl = stripeUrl(req.tripId, req.id, payload?.email, chosen);
  const tampered = payload && (payload.places !== req.places || payload.trip !== req.tripId || payload.total !== req.amountCents);
  const phoneOk = phone.replace(/\D/g, "").length >= 8;
  const first = req.name.split(" ")[0];

  // Step 1: a plain confirmation with the booking details and no links.
  const confirmation = [
    `Hola ${first}! Your reservation with Binatna is confirmed ✅`,
    ``,
    `Name: ${req.name}`,
    `Trip: ${req.tripTitle}`,
    trip ? `Date: ${longDate(departureDate(trip))}, departure ${trip.departTime}` : null,
    trip ? `Meeting point: ${trip.meetingPoint}` : null,
    `Places: ${req.places}`,
    `Total: ${euros(req.amountCents)}`,
    `Reference: ${req.id}`,
    ``,
    `We'll send you the payment link in the next message.`,
  ].filter((l) => l !== null).join("\n");

  // Step 2: the Stripe link. Stripe sends the customer on to the pass form after paying.
  const payment = [
    `Here is your secure payment link for ${req.tripTitle} (${req.places} place${req.places > 1 ? "s" : ""}, ${euros(req.amountCents)}):`,
    payUrl ?? "",
    ``,
    req.places > 1 ? `Please set the quantity to ${req.places} on the payment page.` : null,
    `After paying you'll be taken to a short form to get your QR boarding pass.`,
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
        {!stripeReady && <Notice tone="warn">No Stripe payment link is set for this trip yet.</Notice>}
        {req.status === "paid" && <Notice tone="ok">Paid {euros(req.paidCents ?? 0)}. {req.passes.length} pass{req.passes.length === 1 ? "" : "es"} issued.</Notice>}
        {req.status === "underpaid" && <Notice tone="error">Stripe received {euros(req.paidCents ?? 0)}, below the {euros(req.amountCents)} quote. No passes were issued.</Notice>}
      </div>

      {req.status === "awaiting_payment" && (
        <section className="mt-8">
          <h2 className="text-3xl font-bold uppercase">Reply to the customer</h2>
          <label htmlFor="phone" className="label mt-4">Customer WhatsApp</label>
          <input id="phone" type="tel" className="field" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+34 600 123 456" />

          <h3 className="mt-6 text-xl font-bold uppercase">1 · Confirm the reservation</h3>
          <pre className="mt-2 whitespace-pre-wrap rounded-md bg-paper-deep p-4 font-sans text-sm">{confirmation}</pre>
          <div className="mt-3 flex flex-wrap gap-3">
            <a className={`btn btn-wa ${!fits || !phoneOk ? "pointer-events-none opacity-50" : ""}`} href={waLink(phone, confirmation)} target="_blank" rel="noopener noreferrer" aria-disabled={!fits || !phoneOk}>
              Send confirmation
            </a>
            <button type="button" className="btn btn-ghost" onClick={() => navigator.clipboard?.writeText(confirmation)}>Copy</button>
          </div>

          <h3 className="mt-8 text-xl font-bold uppercase">2 · Send the payment link</h3>
          {links.length > 1 && (
            <fieldset className="mt-2 space-y-2">
              <legend className="label">Stripe link</legend>
              {links.map((l, i) => {
                const from = i * l.places + 1;
                return (
                  <label key={i} className="flex items-center gap-2 text-sm">
                    <input type="radio" name="link" checked={chosen === i} onChange={() => setLinkIndex(i)} />
                    Link {i + 1} · places {from}–{from + l.places - 1}
                    {i === pickLink(req.tripId, sold ?? 0) && <span className="text-xs font-semibold uppercase text-pine">next to sell</span>}
                  </label>
                );
              })}
              {sold != null && <p className="text-xs text-ink-soft">{sold} place{sold === 1 ? "" : "s"} paid on this trip so far.</p>}
            </fieldset>
          )}
          <pre className="mt-2 whitespace-pre-wrap break-all rounded-md bg-paper-deep p-4 font-sans text-sm">{payment}</pre>
          <div className="mt-3 flex flex-wrap gap-3">
            <a className={`btn btn-wa ${!fits || !stripeReady || !phoneOk ? "pointer-events-none opacity-50" : ""}`} href={waLink(phone, payment)} target="_blank" rel="noopener noreferrer" aria-disabled={!fits || !stripeReady}>
              Send payment link
            </a>
            <button type="button" className="btn btn-ghost" onClick={() => navigator.clipboard?.writeText(payment)}>Copy</button>
          </div>
        </section>
      )}
    </Page>
  );
}
