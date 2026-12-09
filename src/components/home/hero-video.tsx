"use client";

import { useEffect, useRef } from "react";

const MOBILE_MEDIA = "(max-width: 767px)";

export type HeroVideoSources = {
  src: string;
  poster: string;
  mobile: { mp4: string; poster: string };
};

/**
 * Home hero background clip. The source is picked in JS (vertical cut on
 * phones, landscape from md up) instead of <source media>, which some mobile
 * browsers ignore, and only H.264 MP4 is used because every phone decodes it
 * in hardware (VP9 WebM at 1080x1920 failed on some iPhones). When autoplay
 * is refused (iOS Low Power Mode, data saver), the poster stays and playback
 * starts on the visitor's first touch or scroll.
 */
export function HeroVideo({ video }: { video: HeroVideoSources }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const mobile = window.matchMedia(MOBILE_MEDIA).matches;
    el.poster = mobile ? video.mobile.poster : video.poster;
    el.src = mobile ? video.mobile.mp4 : video.src;
    el.muted = true;
    el.defaultMuted = true;

    const reveal = () => el.classList.remove("opacity-0");
    const tryPlay = () => {
      const p = el.play();
      if (p) p.catch(() => {});
    };
    const events = ["touchstart", "pointerdown", "scroll", "keydown"] as const;
    const onInteract = () => {
      tryPlay();
      events.forEach((e) => window.removeEventListener(e, onInteract));
    };
    const onVisible = () => {
      if (document.visibilityState === "visible" && el.paused) tryPlay();
    };

    el.addEventListener("playing", reveal);
    events.forEach((e) => window.addEventListener(e, onInteract, { passive: true, once: true }));
    document.addEventListener("visibilitychange", onVisible);
    el.load();
    tryPlay();

    return () => {
      el.removeEventListener("playing", reveal);
      events.forEach((e) => window.removeEventListener(e, onInteract));
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [video]);

  return (
    <video
      ref={ref}
      className="absolute inset-0 size-full object-cover opacity-0 transition-opacity duration-700 motion-reduce:hidden"
      autoPlay
      muted
      loop
      playsInline
      preload="auto"
      disablePictureInPicture
      disableRemotePlayback
      data-no-motion
    />
  );
}
