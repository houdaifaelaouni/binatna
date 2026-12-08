"use client";

/** The current year, computed in the browser so the footer can stay prerendered. */
export function CurrentYear() {
  return <span suppressHydrationWarning>{new Date().getFullYear()}</span>;
}
