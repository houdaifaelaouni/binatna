"use client";

import { useSyncExternalStore } from "react";

/** Year the site was built; the browser swaps in the real current year, so pages stay prerendered. */
const BUILD_YEAR = 2026;
const subscribe = () => () => {};

export function CurrentYear() {
  const year = useSyncExternalStore(
    subscribe,
    () => new Date().getFullYear(),
    () => BUILD_YEAR,
  );
  return <span>{year}</span>;
}
