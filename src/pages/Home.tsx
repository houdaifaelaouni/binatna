import { Link } from "react-router-dom";
import { TRIPS, departureDate, placesLeft, type Trip } from "../data/trips";
import { euros, shortDate, longDate } from "../lib/format";
import Scene, { HorizonStrip } from "../components/Scene";

function DepartureBoard() {
  const rows = [...TRIPS].sort((a, b) => a.dayOffset - b.dayOffset);
  return (
    <div className="board" aria-label="Next departures">
      <div className="mb-3 flex items-center justify-between text-[11px] uppercase tracking-[0.2em] text-paper/60">
        <span>Sortides · Departures</span>
        <span className="flex items-center gap-1.5"><span className="blink inline-block h-2 w-2 rounded-full bg-[#4ade80]" />Live</span>
      </div>
      <table className="w-full border-separate border-spacing-y-1.5 text-left">
        <thead className="text-[10px] uppercase tracking-widest text-paper/50">
          <tr><th className="font-normal">Date</th><th className="font-normal">Time</th><th className="font-normal">Destination</th><th className="text-right font-normal">Left</th></tr>
        </thead>
        <tbody>
          {rows.map((t) => {
            const left = placesLeft(t);
            return (
              <tr key={t.id}>
                <td><span className="flap">{shortDate(departureDate(t)).toUpperCase()}</span></td>
                <td><span className="flap">{t.departTime}</span></td>
                <td className="truncate"><Link to={`/trips/${t.id}`} className="text-paper hover:text-amber">{t.boardName}</Link></td>
                <td className="text-right"><span className={`flap ${left <= 15 ? "text-rust" : "text-[#4ade80]"}`}>{String(left).padStart(2, "0")}</span></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function TicketStrip({ trip }: { trip: Trip }) {
  const left = placesLeft(trip);
  const pct = Math.round((trip.booked / trip.capacity) * 100);
  return (
    <article className="ticket">
      <Scene scene={trip.scene} className="h-36 w-full shrink-0 sm:h-auto sm:w-56" />
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div>
          <p className="kicker">{trip.region}</p>
          <h3 className="mt-1 text-3xl font-bold uppercase">
            <Link to={`/trips/${trip.id}`} className="hover:text-pine">{trip.title}</Link>
          </h3>
        </div>
        <p className="text-ink-soft">{trip.blurb}</p>
        <dl className="mt-auto grid grid-cols-2 gap-x-4 gap-y-1 text-sm sm:grid-cols-4">
          <div><dt className="text-ink-soft">Date</dt><dd className="font-semibold">{shortDate(departureDate(trip))}</dd></div>
          <div><dt className="text-ink-soft">Departs</dt><dd className="font-semibold">{trip.departTime}</dd></div>
          <div><dt className="text-ink-soft">Duration</dt><dd className="font-semibold">{trip.duration}</dd></div>
          <div><dt className="text-ink-soft">Places left</dt><dd className={`font-semibold ${left <= 15 ? "text-rust" : ""}`}>{left} of {trip.capacity}</dd></div>
        </dl>
        <div className="h-1.5 overflow-hidden rounded-full bg-paper-deep" aria-hidden><div className="h-full bg-amber" style={{ width: `${pct}%` }} /></div>
      </div>
      <div className="stub perf-v">
        <span className="text-xs uppercase tracking-[0.2em] text-paper/70">From</span>
        <span className="font-display text-5xl font-bold">{euros(trip.priceCents)}</span>
        <span className="text-xs text-paper/70">per place</span>
        <Link to={`/trips/${trip.id}`} className="btn btn-primary mt-2 !px-4 !py-2 !text-base">Choose</Link>
      </div>
    </article>
  );
}

export default function Home() {
  const next = [...TRIPS].sort((a, b) => a.dayOffset - b.dayOffset)[0];
  return (
    <>
      <section className="mx-auto grid max-w-6xl items-center gap-8 px-4 pb-6 pt-10 md:grid-cols-[1.2fr_1fr] md:pt-16">
        <div>
          <p className="kicker">Day trips from Barcelona</p>
          <h1 className="mt-3 text-6xl font-bold uppercase sm:text-7xl">Out at eight.<br /><span className="text-pine">Back for dinner.</span></h1>
          <p className="mt-5 max-w-lg text-lg text-ink-soft">
            Mountains, coves and old towns by coach, with a guide on board. Pick your places, send the request on WhatsApp,
            pay on Stripe and your boarding pass arrives on your phone.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <a href="#departures" className="btn btn-pine">See departures</a>
            <Link to={`/trips/${next.id}`} className="btn btn-ghost">Next: {longDate(departureDate(next)).split(" ")[0]}</Link>
          </div>
        </div>
        <DepartureBoard />
      </section>
      <HorizonStrip />

      <section id="departures" className="mx-auto max-w-6xl scroll-mt-6 px-4 py-12">
        <div className="mb-6 flex items-end justify-between gap-4">
          <h2 className="text-5xl font-bold uppercase">On sale now</h2>
          <p className="hidden text-sm text-ink-soft sm:block">Prices per place, coach and guide included.</p>
        </div>
        <div className="flex flex-col gap-6">
          {TRIPS.map((t) => <TicketStrip key={t.id} trip={t} />)}
        </div>
      </section>

      <section className="bg-pine-deep text-paper">
        <div className="mx-auto max-w-6xl px-4 py-14">
          <p className="kicker !text-amber">How it works</p>
          <h2 className="mt-2 text-5xl font-bold uppercase">Four steps to your seat</h2>
          <ol className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["Request", "Choose a trip and how many places. We work out the price."],
              ["WhatsApp", "Your request opens in WhatsApp, already written. Just press Send."],
              ["Pay", "We confirm the seats and reply with a secure Stripe payment link."],
              ["Board", "Your QR pass is issued the moment the payment lands. Show it to the driver."],
            ].map(([t, d], i) => (
              <li key={t} className="rounded-lg border border-paper/15 p-5">
                <span className="font-display text-5xl font-bold text-amber">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-2 text-2xl font-semibold uppercase">{t}</h3>
                <p className="mt-1 text-paper/75">{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}
