"use client";

/*
 * Phone field with a country-code picker (owner, 2026-12-25): a small box with
 * the flag and code (🇪🇸 +34 by default) that opens a list of every country,
 * Spain and Morocco first, then the Arab countries; next to it the number,
 * with a grey hint ("666 6** ***") so people know to start with 6.
 * The form receives one field, `name`, as "+34 612345678" ("" when empty),
 * so the server actions and the database stay as they were.
 */
import { ChevronDown } from "lucide-react";
import { useEffect, useId, useMemo, useState, type ReactNode } from "react";
import { useLocale } from "@/components/i18n/provider";
import { controlClasses } from "@/components/ui/field";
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
  const id = useId();
  const initial = splitPhone(value ?? defaultValue);
  const [country, setCountry] = useState(initial.country);
  const [rest, setRest] = useState(initial.rest);
  // Country names depend on the browser's Intl data: build the full list only
  // after hydration, so the server and browser render the same markup.
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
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

  const option = ({ iso, name: n }: { iso: string; name: string }) => (
    <option key={iso} value={iso}>
      {`${flagEmoji(iso)} ${n} +${DIAL_CODES[iso]}`}
    </option>
  );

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
      <div dir="ltr" className="flex gap-2">
        <div
          className={cn(
            controlClasses,
            "relative flex w-auto shrink-0 items-center gap-1.5 px-3",
            "has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand",
            error && "ring-error_subtle",
          )}
        >
          <span aria-hidden className="text-lg leading-none">
            {flagEmoji(country)}
          </span>
          <span aria-hidden className="tabular-nums">
            +{dial}
          </span>
          <ChevronDown aria-hidden className="size-4 text-quaternary" />
          <select
            aria-label={`${label}: ${dial ? `+${dial}` : ""}`}
            value={country}
            onChange={(e) => update(e.target.value, rest)}
            className="absolute inset-0 cursor-pointer appearance-none opacity-0"
          >
            {ready ? (
              <>
                {top.map(option)}
                <option disabled>──────────</option>
                {others.map(option)}
              </>
            ) : (
              <option value={country}>{`${flagEmoji(country)} +${dial}`}</option>
            )}
          </select>
        </div>
        <input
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
