import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api, type BookingRequest } from "../lib/api";
import { getTrip, departureDate } from "../data/trips";
import { euros, longDate } from "../lib/format";
import { stripeUrl } from "../lib/payments";
import { TEAM_NUMBER, waLink } from "../lib/whatsapp";
import { setLastRequest } from "../lib/storage";
import { Notice, Page } from "../components/Layout";

export default function PayPage() {
  const [params] = useSearchParams();
  const ref = (params.get("r") || "").toUpperCase();
  const [req, setReq] = useState<BookingRequest | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!ref) {
      setError("This payment link is missing its booking reference.");
      return;
    }
    api.getRequest(ref).then((r) => { setReq(r); setLastRequest(r.tripId, r.id); }).catch(() => setError(`We could not find booking ${ref}.`));
  }, [ref]);

  if (error) return <Page narrow><Notice tone="error">{error}</Notice><a className="btn btn-wa mt-4" href={waLink(TEAM_NUMBER, `Hola! Problem with payment link ${ref}`)}>Message us</a></Page>;
  if (!req) return <Page narrow><p className="text-ink-soft">Loading…</p></Page>;

  const trip = getTrip(req.tripId);
  const url = stripeUrl(req.tripId, req.id);

  return (
    <Page narrow>
      <p className="kicker">Payment · {req.id}</p>
      <h1 className="mt-2 text-5xl font-bold uppercase">{req.tripTitle}</h1>
      {trip && <p className="mt-2 text-lg text-ink-soft">{longDate(departureDate(trip))} · departs {trip.departTime} from {trip.meetingPoint}</p>}

      {req.status === "paid" ? (
        <div className="mt-8 space-y-4">
          <Notice tone="ok">This booking is already paid.</Notice>
          <Link className="btn btn-pine" to={`/generate-pass?ref=${req.id}`}>Get your boarding pass</Link>
        </div>
      ) : (
        <>
          <div className="ticket mt-8">
            <div className="flex-1 p-5">
              <p className="label">You are paying for</p>
              <p className="text-2xl font-semibold">{req.places} place{req.places > 1 ? "s" : ""} · {req.name}</p>
              <p className="mt-3 text-sm text-ink-soft">On the Stripe page, set the <strong>quantity to {req.places}</strong> so the total matches. Passes are issued only when the full amount is received.</p>
            </div>
            <div className="stub perf-v">
              <span className="text-xs uppercase tracking-widest text-paper/70">Total</span>
              <span className="font-display text-4xl font-bold">{euros(req.amountCents)}</span>
            </div>
          </div>
          {req.status === "underpaid" && <div className="mt-4"><Notice tone="error">We received {euros(req.paidCents ?? 0)}, less than the total. Please message the booking team before paying again.</Notice></div>}
          {url ? (
            <a href={url} className="btn btn-primary mt-6 w-full">Pay {euros(req.amountCents)} on Stripe</a>
          ) : (
            <div className="mt-6"><Notice tone="warn">Online payment is not set up for this trip yet. Please message the booking team.</Notice></div>
          )}
          <p className="mt-3 text-center text-xs text-ink-soft">You will be taken to Stripe's secure checkout. We never see your card details.</p>
        </>
      )}
    </Page>
  );
}
