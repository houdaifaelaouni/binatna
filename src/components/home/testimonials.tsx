"use client";

/*
 * Google reviews block: "Opiniones" title, five highlighted reviews in a
 * slider, then the "EXCELENTE" rating badge (average + count of our Google
 * reviews, Google wordmark), then a slider with the rest. Only real reviews approved in the admin are shown, and the
 * section does not render at all until there is at least one.
 */
import { ChevronLeft, ChevronRight, Star } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Review } from "@/lib/content/queries";
import { pickFeatured } from "@/lib/content/reviews";
import { useT } from "@/components/i18n/provider";

const LONG = 240;

/** First letter of the name, like Google shows it when a reviewer has no photo. */
function initial(name: string): string {
  return Array.from(name.trim())[0]?.toLocaleUpperCase() || "?";
}

/** Google's own palette for letter avatars; the same name always gets the same colour. */
const AVATAR_COLORS = [
  "#1b5e20",
  "#33691e",
  "#0d47a1",
  "#4a148c",
  "#880e4f",
  "#bf360c",
  "#e65100",
  "#006064",
  "#3e2723",
  "#5d4037",
  "#ad1457",
  "#7b1fa2",
];
function avatarColor(name: string): string {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.codePointAt(0)!) >>> 0;
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
}

/** Reviewer photo from Google, or their initials when there is none or it fails to load. */
function Avatar({ name, src }: { name: string; src: string | null }) {
  const [broken, setBroken] = useState(false);
  const ref = useRef<HTMLImageElement>(null);
  // An image that failed before React hydrated never fires onError: check it once mounted.
  useEffect(() => {
    const img = ref.current;
    if (img && img.complete && img.naturalWidth === 0) setBroken(true);
  }, []);
  if (src && !broken) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- tiny remote avatar, no optimisation needed
      <img
        ref={ref}
        src={src}
        alt=""
        width={48}
        height={48}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setBroken(true)}
        className="size-12 shrink-0 rounded-full object-cover ring-1 ring-secondary"
      />
    );
  }
  return (
    <span
      aria-hidden
      style={{ backgroundColor: avatarColor(name) }}
      className="flex size-12 shrink-0 items-center justify-center rounded-full text-xl font-medium text-white"
    >
      {initial(name)}
    </span>
  );
}

function ReviewCard({ review, inSlider = true }: { review: Review; inSlider?: boolean }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  // Highlighted cards always show the whole text; slider cards clamp long ones.
  const long = inSlider && review.text.length > LONG;
  return (
    <li
      className={
        inSlider
          ? "w-[85%] shrink-0 snap-start sm:w-[calc(50%-12px)] lg:w-[calc(33.333%-16px)]"
          : ""
      }
    >
      <figure className="flex h-full flex-col rounded-3xl bg-primary p-7 shadow-lg ring-1 ring-secondary ring-inset">
        <svg aria-hidden viewBox="0 0 32 24" className="h-6 w-8 text-brand-300" fill="currentColor">
          <path d="M0 24V14.4C0 6.4 4.5 1.3 12 0l1.6 3.2C9.7 4.5 8 7 7.8 10H13v14H0Zm19 0V14.4C19 6.4 23.5 1.3 31 0l1.6 3.2c-3.9 1.3-5.6 3.8-5.8 6.8H32v14H19Z" />
        </svg>
        {review.rating && (
          <p
            className="mt-4 flex gap-0.5"
            role="img"
            aria-label={t("{n} de 5 estrellas", { n: review.rating })}
          >
            {Array.from({ length: 5 }, (_, i) => (
              <Star
                key={i}
                aria-hidden
                className={
                  i < review.rating!
                    ? "size-5 fill-[#fbbc05] text-[#fbbc05]"
                    : "size-5 fill-[#dadce0] text-[#dadce0]"
                }
              />
            ))}
          </p>
        )}
        <blockquote
          className={
            "mt-4 text-md whitespace-pre-line text-secondary " +
            (open || !inSlider ? "" : "line-clamp-6")
          }
        >
          {review.text}
        </blockquote>
        {long && (
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className="mt-3 self-start rounded-md text-md font-medium text-brand-secondary hover:underline"
          >
            {open ? t("Leer menos") : t("Leer más")}
          </button>
        )}
        <figcaption className="mt-auto flex items-center gap-3 pt-6">
          <Avatar name={review.author} src={review.avatarUrl} />
          <span>
            <span className="block font-semibold text-primary">{review.author}</span>
            <span className="flex items-center gap-1.5 text-sm text-tertiary">
              <GoogleG className="size-4" />
              {t("Reseña de Google")}
            </span>
          </span>
        </figcaption>
      </figure>
    </li>
  );
}

/**
 * Card for the reviews under the Google rating, after the owner's reference
 * (2026-12-06): avatar, name and source on top with the Google "G" on the
 * right, stars with a blue verified tick, then the text. One card per
 * screen on a phone.
 */
function GoogleReviewCard({ review }: { review: Review }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const long = review.text.length > LONG;
  return (
    <li className="w-[92%] shrink-0 snap-center sm:w-[calc(50%-12px)] sm:snap-start lg:w-[calc(33.333%-16px)]">
      <figure className="flex h-full flex-col rounded-2xl bg-primary p-6 shadow-[0_8px_30px_rgba(4,34,75,0.08)] ring-1 ring-secondary ring-inset">
        <figcaption className="flex items-start gap-3.5">
          <Avatar name={review.author} src={review.avatarUrl} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-lg leading-6 font-semibold text-primary">
              {review.author}
            </span>
            <span className="block text-sm text-tertiary">{t("Reseña de Google")}</span>
          </span>
          <GoogleG className="size-7 shrink-0" />
        </figcaption>
        <div className="mt-4 flex items-center gap-1.5">
          {review.rating && (
            <p
              className="flex gap-0.5"
              role="img"
              aria-label={t("{n} de 5 estrellas", { n: review.rating })}
            >
              {Array.from({ length: 5 }, (_, i) => (
                <Star
                  key={i}
                  aria-hidden
                  className={
                    i < review.rating!
                      ? "size-5 fill-[#fbbc05] text-[#fbbc05]"
                      : "size-5 fill-[#dadce0] text-[#dadce0]"
                  }
                />
              ))}
            </p>
          )}
          <VerifiedTick />
        </div>
        <blockquote
          className={
            "mt-3 text-md leading-7 whitespace-pre-line text-primary " +
            (open ? "" : "line-clamp-5")
          }
        >
          {review.text}
        </blockquote>
        {long && (
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className="mt-2 self-start rounded-md text-sm font-medium text-tertiary hover:text-primary hover:underline"
          >
            {open ? t("Leer menos") : t("Leer más")}
          </button>
        )}
      </figure>
    </li>
  );
}

/** Google-style blue badge with a white tick (decorative; the card already says it is from Google). */
function VerifiedTick() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-5">
      <path
        fill="#4285F4"
        d="m12 1 2.6 1.9 3.2-.2 1 3 2.6 1.9-1 3.1 1 3.1-2.6 1.9-1 3-3.2-.2L12 23l-2.6-1.9-3.2.2-1-3-2.6-1.9 1-3.1-1-3.1 2.6-1.9 1-3 3.2.2Z"
      />
      <path
        fill="none"
        stroke="#fff"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="m7.5 12.2 3 3 6-6.2"
      />
    </svg>
  );
}

/** Thin bar under a slider that fills as it scrolls, like the reference. */
function ScrollProgress({ track }: { track: React.RefObject<HTMLUListElement | null> }) {
  const [state, setState] = useState({ left: 0, width: 1 });
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const update = () => {
      const max = el.scrollWidth;
      setState({ left: el.scrollLeft / max, width: Math.min(1, el.clientWidth / max) });
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [track]);
  if (state.width >= 1) return null;
  return (
    <div
      aria-hidden
      className="relative mx-auto mt-2 h-1 w-64 overflow-hidden rounded-full bg-[#d0d5dd]"
    >
      <span
        className="absolute inset-y-0 rounded-full bg-[#475467] transition-[left] duration-150"
        style={{ left: `${state.left * 100}%`, width: `${state.width * 100}%` }}
      />
    </div>
  );
}

/** Google's four-colour "G", for the review source line and the section badge. */
function GoogleG({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 48 48" className={className}>
      <path
        fill="#EA4335"
        d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.9 6.1C12.4 13.7 17.7 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.7 6c4.5-4.2 6.9-10.3 6.9-17.7z"
      />
      <path
        fill="#FBBC05"
        d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C.9 16.6 0 20.2 0 24s.9 7.4 2.6 10.7l7.9-6.1z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.1 1.4-4.9 2.3-8.2 2.3-6.3 0-11.6-4.2-13.5-9.9l-7.9 6.1C6.6 42.6 14.6 48 24 48z"
      />
    </svg>
  );
}

export function Testimonials({
  locale = "es",
  reviews,
  summary,
  title,
}: {
  locale?: string;
  /** Section title; defaults to the general one used on the home page. */
  title?: string;
  reviews: Review[];
  /** Average rating and review count shown on the Google Business Profile. */
  summary?: { rating: number; count: number };
  /** Unused since the "Escribir una reseña" button was removed (kept so callers compile). */
  reviewUrl?: string | null;
}) {
  const t = useT();
  const track = useRef<HTMLUListElement>(null);
  const featuredTrack = useRef<HTMLUListElement>(null);
  if (reviews.length === 0) return null;

  const scrollBy = (ref: React.RefObject<HTMLUListElement | null>, dir: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    const card = el.querySelector("li")?.getBoundingClientRect().width ?? el.clientWidth;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * (card + 24), behavior: reduce ? "auto" : "smooth" });
  };
  const arrow =
    "flex size-12 items-center justify-center rounded-full bg-primary text-primary shadow-xs ring-1 ring-primary ring-inset transition hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600";

  const { featured, rest } = pickFeatured(reviews, 5);
  const label =
    summary && summary.rating >= 4.5
      ? t("EXCELENTE")
      : summary && summary.rating >= 4
        ? t("MUY BUENO")
        : t("BUENO");
  // "A base de {n} reseñas" with the number in bold, in every language.
  const [before, after] = t("A base de {n} reseñas", { n: "\u0000" }).split("\u0000");

  return (
    <section
      aria-labelledby="opiniones-heading"
      className="border-t border-secondary py-16 md:py-24"
    >
      <div className="container-site">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-sm font-bold tracking-[0.2em] text-brand-secondary uppercase">
            {t("Opiniones")}
          </p>
          <h2
            id="opiniones-heading"
            className="mt-4 text-3xl leading-[1.1] font-bold text-primary uppercase md:text-5xl md:leading-[1.1]"
          >
            {title ?? t("Lo que nuestros clientes dicen de nosotros")}
          </h2>
        </div>

        <div className="mt-10 md:mt-14">
          {featured.length > 1 && (
            <div className="mb-4 hidden justify-end gap-3 md:flex">
              <button
                type="button"
                aria-label={t("Opiniones anteriores")}
                onClick={() => scrollBy(featuredTrack, -1)}
                className={arrow}
              >
                <ChevronLeft aria-hidden className="size-5" />
              </button>
              <button
                type="button"
                aria-label={t("Más opiniones")}
                onClick={() => scrollBy(featuredTrack, 1)}
                className={arrow}
              >
                <ChevronRight aria-hidden className="size-5" />
              </button>
            </div>
          )}
          <ul
            ref={featuredTrack}
            tabIndex={0}
            aria-label={t("Reseñas destacadas")}
            className="flex snap-x snap-mandatory items-stretch gap-6 overflow-x-auto scroll-smooth pb-6 [scrollbar-width:none] motion-reduce:scroll-auto [&::-webkit-scrollbar]:hidden"
          >
            {featured.map((r) => (
              <ReviewCard key={r.id} review={r} />
            ))}
          </ul>
        </div>

        {summary && summary.count > 0 && (
          <div className="mx-auto mt-8 flex max-w-xl flex-col items-center gap-3 text-center">
            <p className="text-3xl font-bold tracking-wide text-primary md:text-4xl">{label}</p>
            <Stars rating={summary.rating} locale={locale} />
            <p className="text-lg text-primary md:text-xl">
              {before}
              <strong className="font-bold">{summary.count}</strong>
              {after}
            </p>
            <span role="img" aria-label="Google" className="mt-1">
              <GoogleWord className="h-10 md:h-12" />
            </span>
          </div>
        )}

        {rest.length > 0 && (
          <div className="mt-12">
            <div className="flex items-center justify-between gap-4">
              <h3 className="sr-only">{t("Más reseñas de Google")}</h3>
              {rest.length > 1 && (
                <div className="ms-auto hidden gap-3 md:flex">
                  <button
                    type="button"
                    aria-label={t("Opiniones anteriores")}
                    onClick={() => scrollBy(track, -1)}
                    className={arrow}
                  >
                    <ChevronLeft aria-hidden className="size-5" />
                  </button>
                  <button
                    type="button"
                    aria-label={t("Más opiniones")}
                    onClick={() => scrollBy(track, 1)}
                    className={arrow}
                  >
                    <ChevronRight aria-hidden className="size-5" />
                  </button>
                </div>
              )}
            </div>
            <ul
              ref={track}
              tabIndex={0}
              aria-label={t("Opiniones de clientes")}
              className="-mx-4 mt-4 flex snap-x snap-mandatory items-stretch gap-4 overflow-x-auto scroll-smooth px-4 pt-2 pb-8 [scrollbar-width:none] motion-reduce:scroll-auto sm:mx-0 sm:gap-6 sm:px-0 [&::-webkit-scrollbar]:hidden"
            >
              {rest.map((r) => (
                <GoogleReviewCard key={r.id} review={r} />
              ))}
            </ul>
            <ScrollProgress track={track} />
          </div>
        )}
      </div>
    </section>
  );
}

/** The "Google" wordmark in its four colours (SVG text, so it is decoration only). */
function GoogleWord({ className = "h-6" }: { className?: string }) {
  const letters: [string, string][] = [
    ["G", "#4285F4"],
    ["o", "#EA4335"],
    ["o", "#FBBC05"],
    ["g", "#4285F4"],
    ["l", "#34A853"],
    ["e", "#EA4335"],
  ];
  return (
    <svg aria-hidden viewBox="0 0 74 26" className={className + " w-auto"}>
      <text
        x="0"
        y="20"
        direction="ltr"
        textAnchor="start"
        fontSize="22"
        fontWeight="600"
        fontFamily="Arial, Helvetica, sans-serif"
      >
        {letters.map(([l, c], i) => (
          <tspan key={i} fill={c}>
            {l}
          </tspan>
        ))}
      </text>
    </svg>
  );
}

/** Five stars filled to the rating, including a part-filled last star (4.6 -> 4 and 60 %). */
function Stars({ rating, locale }: { rating: number; locale: string }) {
  const t = useT();
  return (
    <p
      className="flex gap-1"
      role="img"
      aria-label={t("{n} de 5 estrellas", {
        n: rating.toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
      })}
    >
      {Array.from({ length: 5 }, (_, i) => {
        const fill = Math.max(0, Math.min(1, rating - i));
        return (
          <span key={i} aria-hidden className="relative size-9 md:size-10">
            <Star className="absolute inset-0 size-full fill-[#d4d4d4] text-[#d4d4d4]" />
            <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
              <Star className="size-9 fill-[#fbbc05] text-[#fbbc05] md:size-10" />
            </span>
          </span>
        );
      })}
    </p>
  );
}
