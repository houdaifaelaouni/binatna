import { Link } from "react-router-dom";
import { TRIPS, departureDate, placesLeft, type Trip } from "../data/trips";
import { euros, shortDate, longDate } from "../lib/format";
import Scene, { HorizonStrip } from "../components/Scene";
import { RouteStrip, useReveal } from "../components/Program";

function DepartureBoard() {
  const rows = [...TRIPS].sort((a, b) => a.date.localeCompare(b.date));
  return (
    <div className="board" aria-label="Próximas salidas">
      <div className="mb-3 flex items-center justify-between text-[11px] uppercase tracking-[0.2em] text-paper/60">
        <span>Sortides · Salidas</span>
        <span className="flex items-center gap-1.5"><span className="blink inline-block h-2 w-2 rounded-full bg-[#4ade80]" />En directo</span>
      </div>
      <table className="w-full border-separate border-spacing-y-1.5 text-left">
        <thead className="text-[10px] uppercase tracking-widest text-paper/50">
          <tr><th className="font-normal">Fecha</th><th className="font-normal">Hora</th><th className="font-normal">Destino</th><th className="text-right font-normal">Libres</th></tr>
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
      {trip.photos?.length
        ? <img src={trip.photos[0].src} alt={trip.photos[0].alt} className="h-48 w-full shrink-0 object-cover sm:h-auto sm:w-64" loading="lazy" />
        : <Scene scene={trip.scene} className="h-36 w-full shrink-0 sm:h-auto sm:w-56" />}
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div>
          <p className="kicker">{trip.region}</p>
          <h3 className="mt-1 text-3xl font-bold uppercase">
            <Link to={`/trips/${trip.id}`} className="hover:text-pine">{trip.title}</Link>
          </h3>
        </div>
        <p className="text-ink-soft">{trip.blurb}</p>
        <dl className="mt-auto grid grid-cols-2 gap-x-4 gap-y-1 text-sm sm:grid-cols-4">
          <div><dt className="text-ink-soft">Fecha</dt><dd className="font-semibold">{shortDate(departureDate(trip))}</dd></div>
          <div><dt className="text-ink-soft">Salida</dt><dd className="font-semibold">{trip.departTime}</dd></div>
          <div><dt className="text-ink-soft">Duración</dt><dd className="font-semibold">{trip.duration}</dd></div>
          <div><dt className="text-ink-soft">Plazas libres</dt><dd className={`font-semibold ${left <= 15 ? "text-rust" : ""}`}>{left} de {trip.capacity}</dd></div>
        </dl>
        <div className="h-1.5 overflow-hidden rounded-full bg-paper-deep" aria-hidden><div className="h-full bg-amber" style={{ width: `${pct}%` }} /></div>
      </div>
      <div className="stub perf-v">
        <span className="text-xs uppercase tracking-[0.2em] text-paper/70">Desde</span>
        <span className="font-display text-5xl font-bold">{euros(trip.priceCents)}</span>
        <span className="text-xs text-paper/70">por plaza</span>
        <Link to={`/trips/${trip.id}`} className="btn btn-primary mt-2 !px-4 !py-2 !text-base">Elegir</Link>
      </div>
    </article>
  );
}

function Gallery() {
  const ref = useReveal<HTMLElement>();
  const trip = TRIPS[0];
  const photos = trip.photos ?? [];
  if (photos.length < 2) return null;
  return (
    <section ref={ref} className="mx-auto max-w-6xl px-4 pt-12">
      <div className="reveal"><RouteStrip stops={["Barcelona", "Grandvalira", "Andorra la Vella", "Barcelona"]} /></div>
      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        {photos.slice(0, 4).map((p, i) => (
          <figure key={p.src} className={`reveal ${i === 0 ? "col-span-2 row-span-2" : ""}`} style={{ transitionDelay: `${i * 100}ms` }}>
            <div className="photo-zoom h-full rounded-lg"><img src={p.src} alt={p.alt} className={`w-full object-cover ${i === 0 ? "h-full min-h-56" : "aspect-[4/3]"}`} loading="lazy" /></div>
            <figcaption className="mt-1 text-xs text-ink-soft">{p.alt}</figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

export default function Home() {
  const next = [...TRIPS].sort((a, b) => a.date.localeCompare(b.date))[0];
  return (
    <>
      <section className="relative overflow-hidden bg-ink text-paper">
        {next.photos?.[0] && <img src={next.photos[0].src} alt="" className="hero-photo absolute inset-0 h-full w-full object-cover opacity-70" />}
        <div className="absolute inset-0 bg-gradient-to-r from-ink/90 via-ink/60 to-ink/20" aria-hidden />
        <div className="snow" aria-hidden />
        <div className="relative mx-auto grid max-w-6xl items-center gap-8 px-4 pb-12 pt-12 md:grid-cols-[1.2fr_1fr] md:pb-20 md:pt-20">
          <div className="reveal in">
            <p className="kicker !text-amber">Excursiones desde Barcelona</p>
            <h1 className="mt-3 text-5xl font-bold uppercase sm:text-7xl">{next.title}</h1>
            <p className="mt-5 max-w-lg text-lg text-paper/85">
              Nieve en Grandvalira por la mañana, compras y mercado de Navidad en Andorra la Vella por la tarde.
              Reserva por WhatsApp, paga con Stripe y recibe tu billete en el móvil.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to={`/trips/${next.id}`} className="btn btn-primary floaty">Reservar plaza · {euros(next.priceCents)}</Link>
              <a href="#departures" className="btn border-2 border-paper/80 text-paper hover:bg-paper hover:text-ink">Ver programa</a>
            </div>
            <p className="mt-4 text-sm text-paper/70">Próxima salida: {longDate(departureDate(next))} · {next.departTime}</p>
          </div>
          <DepartureBoard />
        </div>
      </section>
      <HorizonStrip />
      <Gallery />

      <section id="departures" className="mx-auto max-w-6xl scroll-mt-6 px-4 py-12">
        <div className="mb-6 flex items-end justify-between gap-4">
          <h2 className="text-5xl font-bold uppercase">A la venta</h2>
          <p className="hidden text-sm text-ink-soft sm:block">Precios por plaza, autocar y guía incluidos.</p>
        </div>
        <div className="flex flex-col gap-6">
          {TRIPS.map((t) => <TicketStrip key={t.id} trip={t} />)}
        </div>
      </section>

      <section className="bg-pine-deep text-paper">
        <div className="mx-auto max-w-6xl px-4 py-14">
          <p className="kicker !text-amber">Cómo funciona</p>
          <h2 className="mt-2 text-5xl font-bold uppercase">Cuatro pasos hasta tu asiento</h2>
          <ol className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["Solicita", "Elige una excursión y cuántas plazas. Nosotros calculamos el precio."],
              ["WhatsApp", "Tu solicitud se abre en WhatsApp ya escrita. Solo tienes que pulsar Enviar."],
              ["Paga", "Confirmamos las plazas y te enviamos un enlace de pago seguro de Stripe."],
              ["Sube", "Después de pagar, rellenas un formulario y recibes tu billete QR. Enséñaselo al conductor."],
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
