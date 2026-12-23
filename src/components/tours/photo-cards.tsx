"use client";

/*
 * Trip photo gallery (owner's request, Dec 2026): one big photo with a row
 * of five small ones under it, in one row on every screen. With more than
 * six photos the fifth small one is darkened with "+N fotos" on top.
 * Any photo opens the full-screen viewer at that photo; the dark tile opens
 * it at the photo behind it. The viewer is a native <dialog> (focus trap,
 * Escape and inert page for free) on black, with one photo per screen:
 * swipe or the soft arrows (hidden at the first/last photo), the keyboard on a
 * computer, and a counter.
 */
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { useT } from "@/components/i18n/provider";
import { PhotoCredit } from "@/components/ui/photo-credit";
import type { TourImage } from "@/lib/tours/types";

/** Photos shown clearly on the page: the big one plus four small ones. */
const CLEAR = 5;
/** Small tiles, in one row: four clear ones plus the dark "+N fotos" one. */
const THUMBS = CLEAR;

export function PhotoCards({
  images,
  title,
}: {
  images: TourImage[];
  /** Kept for callers; the gallery no longer shows captions. */
  captions?: string[];
  title: string;
}) {
  const t = useT();
  const dialog = useRef<HTMLDialogElement>(null);
  const track = useRef<HTMLUListElement>(null);
  const [current, setCurrent] = useState(0);
  const total = images.length;

  const go = useCallback((index: number, smooth = true) => {
    const el = track.current?.children[index] as HTMLElement | undefined;
    el?.scrollIntoView({
      behavior: smooth ? "smooth" : "instant",
      block: "nearest",
      inline: "start",
    });
  }, []);

  const open = (index: number) => {
    setCurrent(index);
    dialog.current?.showModal();
    // Jump straight to the photo, after the dialog has laid out.
    requestAnimationFrame(() => go(index, false));
  };

  // Keep the counter in step with whatever photo is on screen (swipe,
  // arrows or keyboard), in both reading directions.
  useEffect(() => {
    const root = track.current;
    if (!root) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setCurrent(Number((e.target as HTMLElement).dataset.i));
        }
      },
      { root, threshold: 0.6 },
    );
    for (const child of Array.from(root.children)) io.observe(child);
    return () => io.disconnect();
  }, [total]);

  const onKey = (e: React.KeyboardEvent) => {
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    if (e.key === "ArrowRight") go(Math.min(total - 1, current + (rtl ? -1 : 1)));
    else if (e.key === "ArrowLeft") go(Math.max(0, current + (rtl ? 1 : -1)));
    else return;
    e.preventDefault();
  };

  if (total === 0) return null;

  const [main, ...rest] = images;
  const thumbs = rest.slice(0, THUMBS);
  // With more than six photos the fifth tile turns into "+N fotos",
  // N = every photo not shown clearly (its own included).
  const hidden = total > CLEAR + 1 ? total - CLEAR : 0;

  return (
    <>
      <div aria-label={t("Fotos: {title}", { title })} role="group">
        {/* The credit sits beside the button, so its text isn't part of the button's name. */}
        <div className="relative">
          <button
            type="button"
            onClick={() => open(0)}
            aria-label={t("Foto {n} de {total}", { n: 1, total })}
            className="group relative block aspect-[4/3] w-full cursor-zoom-in overflow-hidden rounded-[18px] bg-[#E3EDF8] shadow-[0_10px_30px_rgba(4,34,75,0.10)]"
          >
            <Image
              src={main.url}
              alt={main.alt}
              fill
              sizes="(min-width: 1024px) 680px, (min-width: 768px) 90vw, 100vw"
              className="object-cover transition-transform duration-600 group-hover:scale-[1.03] motion-reduce:transition-none"
            />
          </button>
          <PhotoCredit credit={main.credit} link={false} className="pointer-events-none" />
        </div>

        {thumbs.length > 0 && (
          <ul className="mt-2.5 grid grid-cols-5 gap-2 sm:gap-2.5">
            {thumbs.map((img, j) => {
              const i = j + 1;
              const more = hidden > 0 && j === thumbs.length - 1;
              return (
                <li key={img.url}>
                  <button
                    type="button"
                    onClick={() => open(i)}
                    // The dark tile's visible "+N fotos" is its name (WCAG 2.5.3).
                    aria-label={more ? undefined : t("Foto {n} de {total}", { n: i + 1, total })}
                    className="group relative block aspect-square w-full cursor-zoom-in overflow-hidden rounded-xl bg-[#E3EDF8]"
                  >
                    <Image
                      src={img.url}
                      alt={more ? "" : img.alt}
                      fill
                      loading="lazy"
                      sizes="(min-width: 1024px) 140px, 20vw"
                      className="object-cover transition-transform duration-600 group-hover:scale-[1.05] motion-reduce:transition-none"
                    />
                    {more && (
                      <span className="absolute inset-0 grid place-items-center bg-[#0F172A]/60 px-1 text-center text-[13px] leading-tight font-bold text-white transition-colors group-hover:bg-[#0F172A]/70 sm:text-lg">
                        {hidden === 1 ? t("+1 foto") : t("+{n} fotos", { n: hidden })}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <dialog
        ref={dialog}
        aria-label={t("Fotos: {title}", { title })}
        onKeyDown={onKey}
        className="m-0 h-dvh max-h-none w-screen max-w-none bg-black p-0 text-white backdrop:bg-black"
      >
        <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between gap-3 bg-gradient-to-b from-black/70 to-transparent px-4 pt-[max(12px,env(safe-area-inset-top))] pb-6">
          <p dir="ltr" className="text-sm font-semibold tabular-nums" aria-live="polite">
            {current + 1} / {total}
          </p>
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            aria-label={t("Cerrar fotos")}
            className="grid size-11 place-items-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
          >
            <X aria-hidden size={22} />
          </button>
        </div>

        <ul
          ref={track}
          className="flex h-full snap-x snap-mandatory overflow-x-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {images.map((img, i) => (
            <li
              key={img.url}
              data-i={i}
              className="relative flex h-full w-full shrink-0 snap-center snap-always items-center justify-center"
            >
              <figure className="relative h-full w-full">
                <Image
                  src={img.url}
                  alt={img.alt}
                  fill
                  sizes="100vw"
                  loading={Math.abs(i - current) <= 1 ? "eager" : "lazy"}
                  className="object-contain"
                />
                {img.credit && (
                  <figcaption className="absolute inset-x-0 bottom-0 px-4 pt-6 pb-[max(14px,env(safe-area-inset-bottom))] text-center text-xs text-white/70">
                    <a
                      href={img.credit.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline-offset-2 hover:underline"
                    >
                      © {img.credit.author} · {img.credit.license} · {img.credit.source}
                    </a>
                  </figcaption>
                )}
              </figure>
            </li>
          ))}
        </ul>

        {total > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(Math.max(0, current - 1))}
              disabled={current === 0}
              aria-label={t("Foto anterior")}
              className="absolute start-3 top-1/2 z-10 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-black/25 text-white/85 backdrop-blur-sm transition hover:bg-black/40 disabled:invisible md:size-12"
            >
              {/* globals.css mirrors chevrons in RTL */}
              <ChevronLeft aria-hidden size={24} strokeWidth={2.25} />
            </button>
            <button
              type="button"
              onClick={() => go(Math.min(total - 1, current + 1))}
              disabled={current === total - 1}
              aria-label={t("Foto siguiente")}
              className="absolute end-3 top-1/2 z-10 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-black/25 text-white/85 backdrop-blur-sm transition hover:bg-black/40 disabled:invisible md:size-12"
            >
              <ChevronRight aria-hidden size={24} strokeWidth={2.25} />
            </button>
          </>
        )}
      </dialog>
    </>
  );
}
