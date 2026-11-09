import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { api, type BookingRequest } from "../lib/api";
import { getTrip, departureDate } from "../data/trips";
import { euros, longDate } from "../lib/format";
import { TEAM_NUMBER, encodePayload, prettyNumber, waLink } from "../lib/whatsapp";
import { Notice, Page } from "../components/Layout";

type Contact = { name: string; email: string; phone: string };

export function buildTeamMessage(req: BookingRequest, contact?: Contact) {
  const trip = getTrip(req.tripId);
  const staff = new URL("/staff", window.location.origin);
  if (contact) {
    staff.searchParams.set("d", encodePayload({ id: req.id, trip: req.tripId, places: req.places, name: contact.name, email: contact.email, phone: contact.phone, total: req.amountCents }));
  } else {
    staff.searchParams.set("r", req.id);
  }
  return [
    `Hola Tripcelona! I'd like to book:`,
    ``,
    `Ref: ${req.id}`,
    `Trip: ${req.tripTitle}${trip ? ` (${longDate(departureDate(trip))}, ${trip.departTime})` : ""}`,
    `Places: ${req.places}`,
    `Total: ${euros(req.amountCents)}`,
    contact ? `Name: ${contact.name}` : `Name: ${req.name}`,
    contact ? `Email: ${contact.email}` : null,
    contact ? `WhatsApp: ${contact.phone}` : null,
    ``,
    `Staff: ${staff.toString()}`,
  ].filter((l) => l !== null).join("\n");
}

export default function RequestPage() {
  const { requestId = "" } = useParams();
  const { state } = useLocation() as { state: (Contact & { opened?: boolean }) | null };
  const [req, setReq] = useState<BookingRequest | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.getRequest(requestId).then(setReq).catch(() => setError("We could not find that request."));
  }, [requestId]);

  if (error) return <Page narrow><Notice tone="error">{error}</Notice><p className="mt-4"><Link to="/" className="underline">Back to trips</Link></p></Page>;
  if (!req) return <Page narrow><p className="text-ink-soft">Loading…</p></Page>;

  const contact = state && state.name ? { name: state.name, email: state.email, phone: state.phone } : undefined;
  const wa = waLink(TEAM_NUMBER, buildTeamMessage(req, contact));
  const trip = getTrip(req.tripId);

  return (
    <Page narrow>
      <p className="kicker">Request {req.status === "paid" ? "paid" : "received"}</p>
      <h1 className="mt-2 text-5xl font-bold uppercase">Now press Send on WhatsApp</h1>
      <p className="mt-3 text-lg text-ink-soft">
        {state?.opened ? "WhatsApp opened in a new tab with your request already written." : "Tap the button below to open WhatsApp with your request already written."}{" "}
        Send it to <strong>{prettyNumber(TEAM_NUMBER)}</strong> and we will reply with the payment link.
      </p>

      <div className="ticket mt-8">
        <div className="flex-1 p-5">
          <p className="label">Reference</p>
          <p className="font-mono text-2xl tracking-widest">{req.id}</p>
          <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
            <div><dt className="text-ink-soft">Trip</dt><dd className="font-semibold">{req.tripTitle}</dd></div>
            {trip && <div><dt className="text-ink-soft">Date</dt><dd className="font-semibold">{longDate(departureDate(trip))}</dd></div>}
            <div><dt className="text-ink-soft">Places</dt><dd className="font-semibold">{req.places}</dd></div>
            <div><dt className="text-ink-soft">Name</dt><dd className="font-semibold">{req.name}</dd></div>
          </dl>
        </div>
        <div className="stub perf-v">
          <span className="text-xs uppercase tracking-widest text-paper/70">Total</span>
          <span className="font-display text-4xl font-bold">{euros(req.amountCents)}</span>
        </div>
      </div>

      <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-wa mt-6 w-full">Open WhatsApp</a>

      <ol className="mt-8 space-y-3 text-ink-soft">
        <li><strong className="text-ink">1.</strong> Send the message. Keep the reference: <span className="font-mono">{req.id}</span>.</li>
        <li><strong className="text-ink">2.</strong> We check the coach and reply with a Stripe payment link.</li>
        <li><strong className="text-ink">3.</strong> After paying, open <Link className="underline" to={`/generate-pass?ref=${req.id}`}>Get your pass</Link> and confirm your email.</li>
      </ol>
      <p className="mt-6 text-sm text-ink-soft">Places are not held until you pay. Changed your mind on the number? <Link className="underline" to={`/trips/${req.tripId}`}>Edit the request</Link>.</p>
    </Page>
  );
}
