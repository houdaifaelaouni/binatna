import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { TRIPS, getTrip, MAX_PLACES } from "../data/trips";
import { demoBooking, saveDemoBooking, savePass } from "../lib/storage";
import { euros } from "../lib/format";
import PassCard from "../components/PassCard";
import { Notice, Page } from "../components/Layout";

const CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const rand = (n: number) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => CHARS[b % CHARS.length]).join("");

// Old local demo checkout, kept for previewing the pass UI. Never contacts Stripe or the API.
export function DemoCheckout() {
  const { bookingId = "demo" } = useParams();
  const navigate = useNavigate();
  const [tripId, setTripId] = useState(TRIPS[0].id);
  const [places, setPlaces] = useState(1);
  const [name, setName] = useState("Demo Passenger");
  const trip = getTrip(tripId)!;
  return (
    <Page narrow>
      <Notice tone="warn">Demo checkout: no payment is taken and the passes are not valid for travel.</Notice>
      <h1 className="mt-6 text-5xl font-bold uppercase">Demo checkout</h1>
      <form className="mt-6 space-y-4" onSubmit={(e) => {
        e.preventDefault();
        const id = bookingId.toUpperCase().slice(0, 20);
        saveDemoBooking({ id, tripId, places, name, codes: Array.from({ length: places }, () => `DEMO${rand(6)}`), createdAt: new Date().toISOString() });
        navigate(`/confirmation/${id}`);
      }}>
        <div><label htmlFor="trip" className="label">Trip</label>
          <select id="trip" className="field" value={tripId} onChange={(e) => setTripId(e.target.value)}>{TRIPS.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}</select></div>
        <div><label htmlFor="places" className="label">Places</label>
          <input id="places" type="number" min={1} max={MAX_PLACES} className="field" value={places} onChange={(e) => setPlaces(Math.max(1, Math.min(MAX_PLACES, Number(e.target.value) || 1)))} /></div>
        <div><label htmlFor="name" className="label">Name</label><input id="name" className="field" value={name} onChange={(e) => setName(e.target.value)} /></div>
        <button className="btn btn-pine w-full">Preview passes · {euros(trip.priceCents * places)}</button>
      </form>
    </Page>
  );
}

export function DemoConfirmation() {
  const { bookingId = "" } = useParams();
  const b = demoBooking(bookingId.toUpperCase());
  useEffect(() => {
    if (!b) return;
    b.codes.forEach((code, i) => savePass({ code, tripTitle: getTrip(b.tripId)?.title ?? b.tripId, passenger: i === 0 ? b.name : `${b.name} +${i}`, demo: true }));
  }, [b?.id]);
  if (!b) return <Page narrow><Notice tone="error">No demo booking {bookingId} on this device.</Notice><Link className="btn btn-ghost mt-4" to="/checkout/demo">Start a demo</Link></Page>;
  const trip = getTrip(b.tripId);
  return (
    <Page narrow>
      <Notice tone="warn">Demo passes: not valid for travel.</Notice>
      <div className="mt-6 space-y-8">
        {b.codes.map((code, i) => (
          <PassCard key={code} pass={{ code, seat: i + 1, places: b.places, passenger: i === 0 ? b.name : `${b.name} +${i}`, tripId: b.tripId, tripTitle: trip?.title ?? b.tripId, requestId: b.id, boardedAt: null, valid: false, demo: true }} />
        ))}
      </div>
    </Page>
  );
}
