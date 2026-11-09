import { Link, NavLink, Outlet } from "react-router-dom";
import { TEAM_NUMBER, prettyNumber } from "../lib/whatsapp";

export function Logo({ light = false, size = "md" }: { light?: boolean; size?: "md" | "lg" }) {
  const mark = size === "lg" ? "h-11 w-11" : "h-9 w-9";
  return (
    <Link to="/" className={`group flex items-center gap-2.5 ${light ? "text-paper" : "text-ink"}`} aria-label="Inicio de Binatna">
      {/* The mark is painted through a mask so it takes the text colour in light and dark areas. */}
      <span
        aria-hidden
        className={`${mark} shrink-0 bg-current`}
        style={{ WebkitMask: "url(/binatna-mark.png) center / contain no-repeat", mask: "url(/binatna-mark.png) center / contain no-repeat" }}
      />
      <span className="flex flex-col leading-none">
        <span className={`font-display font-bold uppercase tracking-[0.12em] ${size === "lg" ? "text-3xl" : "text-[1.6rem]"}`}>Binatna</span>
        <span className={`mt-0.5 font-display text-[0.62rem] font-semibold uppercase tracking-[0.18em] whitespace-nowrap ${light ? "text-amber" : "text-pine"}`}>Excursiones · Barcelona</span>
      </span>
    </Link>
  );
}

const nav = ({ isActive }: { isActive: boolean }) =>
  `whitespace-nowrap font-display text-sm sm:text-base font-semibold uppercase tracking-wider ${isActive ? "text-pine underline decoration-amber decoration-2 underline-offset-4" : "text-ink-soft hover:text-ink"}`;

export default function Layout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-line bg-paper/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <Logo />
          <nav className="flex items-center gap-3 sm:gap-5">
            <NavLink to="/" end className={nav}>Viajes</NavLink>
            <NavLink to="/pass" className={nav}>Mi billete</NavLink>
          </nav>
        </div>
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="mt-16 bg-ink text-paper/80">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 sm:grid-cols-3">
          <div>
            <Logo light size="lg" />
            <p className="mt-3 text-sm">Excursiones de un día desde Barcelona en autocar. Grupos pequeños, guías de verdad y de vuelta para cenar.</p>
          </div>
          <div className="text-sm">
            <p className="kicker !text-amber">Equipo de reservas</p>
            <p className="mt-2">WhatsApp <a className="underline" href={`https://wa.me/${TEAM_NUMBER}`}>{prettyNumber(TEAM_NUMBER)}</a></p>
            <p>Todos los días, de 09:00 a 21:00</p>
          </div>
          <div className="text-sm">
            <p className="kicker !text-amber">¿Ya has pagado?</p>
            <p className="mt-2"><Link className="underline" to="/generate-pass">Consigue tu billete</Link></p>
            <p><Link className="underline" to="/pass">Buscar un billete guardado</Link></p>
          </div>
        </div>
        <p className="border-t border-paper/10 py-4 text-center text-xs text-paper/50">© {new Date().getFullYear()} Binatna · Pagos gestionados por Stripe</p>
      </footer>
    </div>
  );
}

export function Page({ children, narrow = false }: { children: React.ReactNode; narrow?: boolean }) {
  return <div className={`mx-auto px-4 py-8 sm:py-12 ${narrow ? "max-w-2xl" : "max-w-6xl"}`}>{children}</div>;
}

export function Notice({ tone = "info", children }: { tone?: "info" | "warn" | "error" | "ok"; children: React.ReactNode }) {
  const tones = {
    info: "border-pine/30 bg-pine/5 text-pine-deep",
    warn: "border-amber bg-amber/15 text-ink",
    error: "border-rust/50 bg-rust/10 text-rust",
    ok: "border-pine bg-pine text-paper",
  };
  return <div role={tone === "error" ? "alert" : "status"} className={`rounded-md border-2 px-4 py-3 text-sm ${tones[tone]}`}>{children}</div>;
}
