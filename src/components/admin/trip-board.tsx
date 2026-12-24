import { ChevronRightIcon } from "lucide-react";
import Link from "next/link";
import { LogoMark } from "@/components/brand/logo";
import { fillTone, type BoardTrip } from "@/lib/admin/trip-board";
import { formatDateLong } from "@/lib/tours/format";
import { cn } from "@/lib/cn";

const TONES = {
  green: "bg-[#DCFCE7] text-[#166534] ring-[#86EFAC]",
  orange: "bg-[#FFEDD5] text-[#9A3412] ring-[#FDBA74]",
  red: "bg-[#FEE2E2] text-[#991B1B] ring-[#FCA5A5]",
};

/** First screen: Binatna's live trips, soonest first, with seats filled. Tap = passenger list. */
export function TripBoard({
  trips,
  heading = "h1",
}: {
  trips: BoardTrip[];
  /** h2 when the page already has its own title (owner dashboard). */
  heading?: "h1" | "h2";
}) {
  const Heading = heading;
  return (
    <section aria-labelledby="excursiones-binatna" className="mb-8">
      <div className="mb-4 flex items-center gap-3">
        <span className="flex size-11 items-center justify-center rounded-xl border border-secondary bg-primary">
          <LogoMark className="h-6 w-auto" />
        </span>
        <Heading
          id="excursiones-binatna"
          className="text-2xl leading-8 font-semibold text-primary md:text-3xl"
        >
          Excursiones de Binatna
        </Heading>
      </div>
      {trips.length === 0 ? (
        <p className="rounded-xl border border-secondary bg-primary p-5 text-sm text-tertiary">
          No hay excursiones próximas.
        </p>
      ) : (
        <ul className="overflow-hidden rounded-2xl border border-secondary bg-primary shadow-xs">
          {trips.map((t) => {
            const tone = fillTone(t.passengers, t.capacity, t.full);
            const shownCount = Math.min(t.passengers, t.capacity);
            return (
              <li key={t.id} className="border-b border-secondary last:border-0">
                <Link
                  href={`/admin/pasajeros/${t.id}`}
                  className="flex items-center gap-3 px-4 py-4 hover:bg-primary_hover md:px-5"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold tracking-wide text-tertiary uppercase">
                      Excursión
                    </p>
                    <p className="mt-0.5 font-semibold text-primary">{t.title}</p>
                    <p className="mt-0.5 text-sm text-tertiary first-letter:uppercase">
                      {formatDateLong(t.startsAt)}
                    </p>
                  </div>
                  <div className="flex max-w-[9rem] shrink-0 flex-col items-end gap-1 text-right">
                    <span
                      className={cn(
                        t.offline
                          ? "rounded-xl px-2.5 py-1 text-sm leading-tight font-bold ring-1 ring-inset"
                          : "rounded-full px-3 py-1 text-base font-bold whitespace-nowrap tabular-nums ring-1 ring-inset",
                        TONES[tone],
                      )}
                    >
                      {t.offline ? "Reservado offline" : `${shownCount}/${t.capacity}`}
                    </span>
                    {t.full && !t.offline && (
                      <span className="text-xs font-semibold text-[#991B1B]">Completo</span>
                    )}
                  </div>
                  <ChevronRightIcon aria-hidden className="size-5 shrink-0 text-quaternary" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
