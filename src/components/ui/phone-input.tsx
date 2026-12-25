"use client";

/*
 * Phone field with a country-code picker (owner, 2026-12-25): a small box with
 * the flag and code (🇪🇸 +34 by default) that opens a list of every country,
 * Spain and Morocco first, then the Arab countries; next to it the number,
 * The list drops down under the box (about half a phone screen) with a
 * "Buscar país o prefijo" search on top; the keyboard only opens when the
 * search is tapped (owner, 2026-12-25).
 * with a grey hint ("666 6** ***") so people know to start with 6.
 * The form receives one field, `name`, as "+34 612345678" ("" when empty),
 * so the server actions and the database stay as they were.
 */
import { Check, ChevronDown, Search } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { useLocale, useT } from "@/components/i18n/provider";
import { controlClasses } from "@/components/ui/field";
import { dirOf } from "@/lib/i18n/config";
import { cn } from "@/lib/cn";
import {
  DEFAULT_COUNTRY,
  DIAL_CODES,
  PLACEHOLDERS,
  TOP_COUNTRIES,
  flagEmoji,
  joinPhone,
  splitPhone,
} from "@/lib/phone/countries";

type Props = {
  label: string;
  name: string;
  required?: boolean;
  hint?: ReactNode;
  error?: string;
  /** Initial number (a stored "+212 6…" picks its country). */
  defaultValue?: string;
  /** Controlled use: the joined "+34 6…" value and its setter. */
  value?: string;
  onChange?: (value: string) => void;
  autoComplete?: string;
  /** Classes for the number box (the admin uses its own control style). */
  controlClassName?: string;
  /** Label style override (admin). */
  labelClassName?: string;
};

function useCountryOptions(locale: string) {
  return useMemo(() => {
    const lang = locale === "arb" ? "ar" : locale;
    let names: Intl.DisplayNames | null = null;
    try {
      names = new Intl.DisplayNames([lang], { type: "region" });
    } catch {
      names = null;
    }
    const label = (iso: string) => names?.of(iso) ?? iso;
    const top = TOP_COUNTRIES.map((iso) => ({ iso, name: label(iso) }));
    const rest = Object.keys(DIAL_CODES)
      .filter((iso) => !TOP_COUNTRIES.includes(iso))
      .map((iso) => ({ iso, name: label(iso) }))
      .sort((a, b) => a.name.localeCompare(b.name, lang));
    return { top, rest };
  }, [locale]);
}

export function PhoneInput({
  label,
  name,
  required,
  hint,
  error,
  defaultValue = "",
  value,
  onChange,
  autoComplete = "tel-national",
  controlClassName,
  labelClassName,
}: Props) {
  const locale = useLocale();
  const t = useT();
  const id = useId();
  const listId = `${id}-countries`;
  const initial = splitPhone(value ?? defaultValue);
  const [country, setCountry] = useState(initial.country);
  const [rest, setRest] = useState(initial.rest);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const numberRef = useRef<HTMLInputElement>(null);
  const { top, rest: others } = useCountryOptions(locale);

  const dial = DIAL_CODES[country] ?? DIAL_CODES[DEFAULT_COUNTRY];
  const joined = joinPhone(country, rest);
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  const update = (nextCountry: string, nextRest: string) => {
    // A pasted "+212 6…" or "0033 6…" switches the country by itself.
    let c = nextCountry;
    let r = nextRest;
    if (/^\s*(\+|00)/.test(nextRest)) ({ country: c, rest: r } = splitPhone(nextRest, nextCountry));
    setCountry(c);
    setRest(r);
    onChange?.(joinPhone(c, r));
  };

  const pick = (iso: string) => {
    update(iso, rest);
    setOpen(false);
    setQuery("");
    numberRef.current?.focus({ preventScroll: true });
  };

  // Close on a tap outside or Escape.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const q = query
    .trim()
    .toLocaleLowerCase(locale)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  const qDigits = q.replace(/^\+|^00/, "");
  const matches = (c: { iso: string; name: string }) => {
    if (!q) return true;
    const n = c.name
      .toLocaleLowerCase(locale)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
    if (/^\d+$/.test(qDigits)) return DIAL_CODES[c.iso].startsWith(qDigits);
    return n.includes(q) || c.iso.toLowerCase() === q;
  };
  const shownTop = top.filter(matches);
  // Names that start with the search come first ("mar" → Marruecos, Martinica…).
  const starts = (c: { name: string }) =>
    q &&
    !/^\d+$/.test(qDigits) &&
    c.name
      .toLocaleLowerCase(locale)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .startsWith(q)
      ? 0
      : 1;
  const shownOthers = others.filter(matches).sort((a, b) => starts(a) - starts(b));

  const row = (c: { iso: string; name: string }) => {
    const selected = c.iso === country;
    return (
      <li key={c.iso} role="option" aria-selected={selected}>
        <button
          type="button"
          onClick={() => pick(c.iso)}
          className={cn(
            "flex w-full items-center gap-2 px-3 py-2.5 text-start text-sm text-primary",
            "hover:bg-secondary focus-visible:bg-secondary focus-visible:outline-none",
            selected && "bg-secondary",
          )}
        >
          <span aria-hidden className="text-lg leading-none">
            {flagEmoji(c.iso)}
          </span>
          <span className="min-w-0 flex-1 leading-snug">{c.name}</span>
          <span dir="ltr" className="text-tertiary tabular-nums">
            +{DIAL_CODES[c.iso]}
          </span>
          <Check
            aria-hidden
            className={cn("size-4 shrink-0 text-brand-secondary", !selected && "invisible")}
          />
        </button>
      </li>
    );
  };

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className={cn("text-sm font-medium text-secondary", labelClassName)}>
        {label}
        {required && (
          <span className="ms-0.5 text-error-primary" aria-hidden>
            *
          </span>
        )}
      </label>
      <input type="hidden" name={name} value={joined} />
      <div ref={rootRef} dir="ltr" className="relative flex gap-2">
        <button
          ref={buttonRef}
          type="button"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-label={`${label}: +${dial}`}
          onClick={() => setOpen((o) => !o)}
          className={cn(
            controlClasses,
            "flex w-auto shrink-0 cursor-pointer items-center gap-1.5 px-3",
            open && "ring-2 ring-brand",
            error && !open && "ring-error_subtle",
          )}
        >
          <span aria-hidden className="text-lg leading-none">
            {flagEmoji(country)}
          </span>
          <span className="tabular-nums">+{dial}</span>
          <ChevronDown
            aria-hidden
            className={cn("size-4 text-quaternary transition-transform", open && "rotate-180")}
          />
        </button>
        <input
          ref={numberRef}
          id={id}
          type="tel"
          inputMode="tel"
          autoComplete={autoComplete}
          required={required}
          maxLength={20}
          placeholder={PLACEHOLDERS[country] ?? ""}
          value={rest}
          onChange={(e) => update(country, e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(controlClasses, "min-w-0 flex-1", controlClassName)}
        />
        {open && (
          <div
            dir={dirOf(locale)}
            className="absolute top-full left-0 z-30 mt-2 w-1/2 min-w-[12.5rem] overflow-hidden rounded-xl bg-primary shadow-lg ring-1 ring-secondary"
          >
            <div className="flex items-center gap-2 border-b border-secondary px-3">
              <Search aria-hidden className="size-4 shrink-0 text-quaternary" />
              {/* Not focused on open, so the phone keyboard only shows when tapped. */}
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("Buscar país o prefijo")}
                aria-label={t("Buscar país o prefijo")}
                aria-controls={listId}
                autoComplete="off"
                enterKeyHint="search"
                dir="auto"
                className="h-11 min-w-0 flex-1 bg-transparent text-sm text-primary outline-none placeholder:text-placeholder"
              />
            </div>
            <ul
              id={listId}
              role="listbox"
              aria-label={label}
              className="max-h-[min(45vh,320px)] overflow-y-auto overscroll-contain py-1"
            >
              {shownTop.map(row)}
              {shownTop.length > 0 && shownOthers.length > 0 && (
                <li
                  role="presentation"
                  aria-hidden
                  className="mx-3.5 my-1 border-t border-secondary"
                />
              )}
              {shownOthers.map(row)}
              {shownTop.length + shownOthers.length === 0 && (
                <li className="px-3.5 py-3 text-sm text-tertiary" dir="auto">
                  {t("No encontramos ese país.")}
                </li>
              )}
            </ul>
          </div>
        )}
      </div>
      {error ? (
        <p id={`${id}-error`} className="text-sm text-error-primary" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-sm text-tertiary">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
