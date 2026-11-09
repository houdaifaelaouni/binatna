import { Link, NavLink, Outlet } from "react-router-dom";
import { TEAM_NUMBER, prettyNumber } from "../lib/whatsapp";

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link to="/" className={`flex items-center gap-2 ${light ? "text-paper" : "text-ink"}`} aria-label="Tripcelona home">
      <svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden>
        <rect width="32" height="32" rx="6" fill="#1E4A3E" />
        <path d="M6 22 L13 12 L18 18 L21 14 L26 22 Z" fill="#E7A33A" />
        <circle cx="23" cy="9" r="3" fill="#F3F0E7" />
      </svg>
      <span className="font-display text-2xl font-bold uppercase tracking-wide">Tripcelona</span>
    </Link>
  );
}

const nav = ({ isActive }: { isActive: boolean }) =>
  `font-display text-base font-semibold uppercase tracking-wider ${isActive ? "text-pine underline decoration-amber decoration-2 underline-offset-4" : "text-ink-soft hover:text-ink"}`;

export default function Layout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-line bg-paper/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <Logo />
          <nav className="flex items-center gap-5">
            <NavLink to="/" end className={nav}>Trips</NavLink>
            <NavLink to="/pass" className={nav}>My pass</NavLink>
          </nav>
        </div>
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="mt-16 bg-ink text-paper/80">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 sm:grid-cols-3">
          <div>
            <Logo light />
            <p className="mt-3 text-sm">Day trips from Barcelona by coach. Small groups, real guides, back for dinner.</p>
          </div>
          <div className="text-sm">
            <p className="kicker !text-amber">Booking team</p>
            <p className="mt-2">WhatsApp <a className="underline" href={`https://wa.me/${TEAM_NUMBER}`}>{prettyNumber(TEAM_NUMBER)}</a></p>
            <p>Every day, 09:00 to 21:00</p>
          </div>
          <div className="text-sm">
            <p className="kicker !text-amber">Already paid?</p>
            <p className="mt-2"><Link className="underline" to="/generate-pass">Get your boarding pass</Link></p>
            <p><Link className="underline" to="/pass">Find a saved pass</Link></p>
          </div>
        </div>
        <p className="border-t border-paper/10 py-4 text-center text-xs text-paper/50">© {new Date().getFullYear()} Tripcelona · Payments handled by Stripe</p>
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
