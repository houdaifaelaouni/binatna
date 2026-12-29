"use client";

import { useState, type ReactNode } from "react";

/** File name from a Content-Disposition header, or the fallback. */
function fileName(header: string | null, fallback: string) {
  const m = header?.match(/filename="?([^";]+)"?/i);
  return m?.[1] ?? fallback;
}

/** Saves a Blob the classic way (desktop browsers, Android). */
function saveBlob(file: File) {
  const url = URL.createObjectURL(file);
  const a = document.createElement("a");
  a.href = url;
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Phones and tablets: the share sheet ("Guardar en Archivos", WhatsApp…). */
function canShareFile(file: File) {
  return (
    typeof navigator !== "undefined" &&
    typeof navigator.canShare === "function" &&
    window.matchMedia("(pointer: coarse)").matches &&
    navigator.canShare({ files: [file] })
  );
}

/**
 * Downloads a PDF without leaving the page. A plain link to a PDF opens it
 * full screen inside the iPhone home-screen app, with no way back. This
 * fetches it and hands it to the share sheet on phones (save to Files,
 * WhatsApp, print) or saves it directly on a computer.
 */
export function PdfDownloadButton({
  href,
  fallbackName = "binatna.pdf",
  className,
  children,
  ariaLabel,
}: {
  href: string;
  fallbackName?: string;
  className?: string;
  children: ReactNode;
  ariaLabel?: string;
}) {
  const [busy, setBusy] = useState(false);
  // iOS can refuse the share sheet when the download took too long after the
  // tap; then the file waits here and the next tap opens the sheet at once.
  const [ready, setReady] = useState<File | null>(null);
  const [error, setError] = useState(false);

  async function deliver(file: File) {
    if (canShareFile(file)) {
      try {
        await navigator.share({ files: [file] });
        setReady(null);
      } catch (e) {
        const name = (e as Error)?.name;
        if (name === "AbortError") setReady(null);
        else if (name === "NotAllowedError") setReady(file);
        else saveBlob(file);
      }
      return;
    }
    saveBlob(file);
    setReady(null);
  }

  async function onClick() {
    setError(false);
    if (ready) return deliver(ready);
    setBusy(true);
    try {
      const res = await fetch(href, { credentials: "same-origin", cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      const blob = await res.blob();
      const file = new File(
        [blob],
        fileName(res.headers.get("Content-Disposition"), fallbackName),
        {
          type: "application/pdf",
        },
      );
      setBusy(false);
      await deliver(file);
    } catch {
      setBusy(false);
      setError(true);
    }
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      aria-label={ariaLabel}
      aria-busy={busy}
      className={className}
    >
      {busy ? "Preparando…" : ready ? "Guardar PDF" : error ? "Error, reintentar" : children}
    </button>
  );
}
