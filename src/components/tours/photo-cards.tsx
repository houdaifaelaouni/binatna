"use client";

/*
 * "Qué vas a vivir" from the owner's v2 mock: photo cards with a short
 * caption (the tour's highlights, in order): the first four photos only,
 * swipeable on a phone and a 2×2 grid from md up. "Mostrar las N fotos"
 * opens all of them. Every photo opens the full-screen viewer (a native
 * <dialog>: focus trap, Escape and inert page for free), which replaces the
 * old wide gallery on the product page.
 */
import { Grid3x3, X } from "lucide-react";
import Image from "next/image";
import { useRef } from "react";
import { useT } from "@/components/i18n/provider";
import { iconButtonClasses } from "@/components/ui/icon-button";
import { PhotoCredit } from "@/components/ui/photo-credit";
import type { TourImage } from "@/lib/tours/types";

const CARDS = 4;

export function PhotoCards({
  images,
  captions,
  title,
}: {
  images: TourImage[];
  captions: string[];
  title: string;
}) {
  const t = useT();
  const dialog = useRef<HTMLDialogElement>(null);
  const total = images.length;
  if (total === 0) return null;

  const open = (index = 0) => {
    dialog.current?.showModal();
    document.getElementById(`foto-${index}`)?.scrollIntoView({ block: "start" });
  };

  return (
    <>
      <ul
        aria-label={t("Fotos: {title}", { title })}
        className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pt-1 pb-5 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-2 md:gap-6 md:overflow-visible md:px-0 md:pb-0 [&::-webkit-scrollbar]:hidden"
      >
        {images.slice(0, CARDS).map((img, i) => {
          const caption = captions[i] ?? null;
          return (
            <li
              key={img.url}
              className="relative flex flex-[0_0_78%] snap-start flex-col overflow-hidden rounded-[18px] border border-[#E5EAEE] bg-white shadow-[0_10px_30px_rgba(4,34,75,0.10)] md:flex-auto"
            >
              <button
                type="button"
                onClick={() => open(i)}
                aria-label={t("Foto {n} de {total}", { n: i + 1, total })}
                className="group relative block aspect-[4/5] w-full cursor-zoom-in overflow-hidden bg-[#E3EDF8] md:aspect-[16/10]"
              >
                <Image
                  src={img.url}
                  alt={img.alt}
                  fill
                  loading="lazy"
                  sizes="(min-width: 1024px) 340px, (min-width: 768px) 45vw, 78vw"
                  className="object-cover object-[center_62%] transition-transform duration-600 group-hover:scale-[1.03] motion-reduce:transition-none"
                />
              </button>
              <PhotoCredit
                credit={img.credit}
                link={false}
                className="pointer-events-none top-3 end-3 bottom-auto"
              />
              {caption && (
                <p className="px-5 pt-4 pb-5 text-[16px] leading-snug font-bold text-[#0F172A]">
                  {caption}
                </p>
              )}
            </li>
          );
        })}
      </ul>

      {total > 1 && (
        <button
          type="button"
          onClick={() => open(0)}
          className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-full border-[1.5px] border-[#BEC8D2] bg-white px-5 text-sm font-bold text-blue transition hover:border-blue md:mt-6"
        >
          <Grid3x3 aria-hidden size={16} />
          {t("Mostrar las {n} fotos", { n: total })}
        </button>
      )}

      <dialog
        ref={dialog}
        aria-label={t("Fotos: {title}", { title })}
        className="m-0 h-dvh max-h-none w-screen max-w-none bg-white p-0 backdrop:bg-ink/60"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border-secondary bg-white px-4 py-3">
          <p className="truncate text-sm font-semibold">{title}</p>
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            aria-label={t("Cerrar fotos")}
            className={iconButtonClasses("soft", "md")}
          >
            <X aria-hidden size={18} />
          </button>
        </div>
        <ul className="mx-auto grid max-w-3xl gap-4 p-4">
          {images.map((img, i) => (
            <li key={img.url} id={`foto-${i}`} className="scroll-mt-20">
              <figure>
                <div className="relative aspect-[3/2] overflow-hidden rounded-xl bg-bg-secondary">
                  <Image
                    src={img.url}
                    alt={img.alt}
                    fill
                    sizes="(min-width: 768px) 736px, 100vw"
                    className="object-cover"
                    loading="lazy"
                  />
                </div>
                {(img.alt || img.credit) && (
                  <figcaption className="mt-2 text-caption text-fg-tertiary">
                    {img.alt}
                    {img.credit && (
                      <>
                        {img.alt ? " · " : ""}
                        <a
                          href={img.credit.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline-offset-2 hover:underline"
                        >
                          © {img.credit.author} · {img.credit.license} · {img.credit.source}
                        </a>
                      </>
                    )}
                  </figcaption>
                )}
              </figure>
            </li>
          ))}
        </ul>
      </dialog>
    </>
  );
}
