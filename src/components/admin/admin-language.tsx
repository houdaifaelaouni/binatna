"use client";

/**
 * English for the admin panel. The admin is written in Spanish; when a team
 * member picks English (cookie admin_lang=en) this swaps every Spanish text
 * on screen, and every text that appears later, for its entry in
 * src/lib/admin/i18n/en.ts. Texts typed by people (trip titles, customer
 * names, form values, the rich-text editor) are never in the dictionary and
 * stay as they are.
 *
 * Only nodes React has already hydrated are touched, so server HTML and the
 * hydrated tree never disagree. ADMIN_LANG_SCRIPT runs before first paint and
 * hides the page for a moment while the first pass runs (at most 1.5 s).
 */
import { createContext, use, useEffect, useSyncExternalStore, type ReactNode } from "react";
import {
  ADMIN_LANG_COOKIE,
  adminLangs,
  createTranslator,
  looksSpanish,
  type AdminLang,
  type Translator,
} from "@/lib/admin/i18n/translate";
import { cx } from "@/components/uui/utils/cx";

/** Inline <script> for the admin <body>: marks <html> before the first paint. */
export const ADMIN_LANG_SCRIPT = `try{if(/(?:^|; )${ADMIN_LANG_COOKIE}=en(?:;|$)/.test(document.cookie)){var h=document.documentElement;h.lang="en";h.setAttribute("data-admin-lang","en")}}catch(e){}`;

/** Hides the page until the first English pass, never longer than 1.5 s. */
export const ADMIN_LANG_CSS = `html[data-admin-lang=en]:not([data-admin-ready]) body{visibility:hidden;animation:admin-lang-reveal 0s 1.5s forwards}@keyframes admin-lang-reveal{to{visibility:visible}}`;

const ATTRS = ["placeholder", "title", "aria-label", "aria-description", "data-tooltip"] as const;
const SKIP = "script,style,textarea,code,pre,[contenteditable],[data-no-translate],[translate=no]";

const LangContext = createContext<{ lang: AdminLang; setLang: (l: AdminLang) => void }>({
  lang: "es",
  setLang: () => {},
});
export const useAdminLang = () => use(LangContext);

const readLang = (): AdminLang =>
  document.documentElement.getAttribute("data-admin-lang") === "en" ? "en" : "es";
const noSubscribe = () => () => {};

const hydrated = new WeakSet<Element>();
function isHydrated(el: Element): boolean {
  if (hydrated.has(el)) return true;
  for (const k in el) {
    if (k.startsWith("__reactFiber$")) {
      hydrated.add(el);
      return true;
    }
  }
  return false;
}

/** What was translated, so a node React changes again is translated again. */
const textDone = new WeakMap<Text, string>();
const attrDone = new WeakMap<Element, Map<string, string>>();
const missing = new Set<string>();

function translateTree(root: Node, t: Translator): boolean {
  let waiting = false;
  const visitText = (node: Text) => {
    const el = node.parentElement;
    const value = node.nodeValue ?? "";
    if (!el || textDone.get(node) === value || el.closest(SKIP)) return;
    if (!isHydrated(el)) {
      waiting = true;
      return;
    }
    const en = t(value);
    if (en !== null) {
      textDone.set(node, en);
      node.nodeValue = en;
    } else if (process.env.NODE_ENV !== "production" && looksSpanish(value)) {
      const key = value.trim();
      if (key && !missing.has(key)) {
        missing.add(key);
        console.warn(`[admin-i18n] missing: ${key}`);
      }
    }
  };
  const visitEl = (el: Element) => {
    if (el.closest(SKIP)) return;
    const isButton = el instanceof HTMLInputElement && /^(submit|button)$/.test(el.type);
    const names = isButton ? [...ATTRS, "value"] : ATTRS;
    for (const name of names) {
      const value = el.getAttribute(name);
      if (!value) continue;
      const done = attrDone.get(el);
      if (done?.get(name) === value) continue;
      if (!isHydrated(el)) {
        waiting = true;
        return;
      }
      const en = t(value);
      if (en === null) continue;
      (done ?? attrDone.set(el, new Map()).get(el)!).set(name, en);
      el.setAttribute(name, en);
    }
  };

  if (root.nodeType === Node.TEXT_NODE) visitText(root as Text);
  else if (root.nodeType === Node.ELEMENT_NODE || root.nodeType === Node.DOCUMENT_NODE) {
    if (root.nodeType === Node.ELEMENT_NODE) visitEl(root as Element);
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (n.nodeType === Node.TEXT_NODE) visitText(n as Text);
      else visitEl(n as Element);
    }
  }
  return waiting;
}

function useEnglish(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const t = createTranslator();
    const html = document.documentElement;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let tries = 0;
    const scan = () => {
      const waiting = translateTree(document.body, t);
      html.setAttribute("data-admin-ready", "");
      // Streamed parts hydrate a little later: look again until they have.
      if (waiting && tries++ < 40) retry = setTimeout(scan, 100);
    };
    scan();
    document.title = t(document.title) ?? document.title;

    const observer = new MutationObserver((records) => {
      let waiting = false;
      for (const r of records) {
        if (r.type === "childList") r.addedNodes.forEach((n) => (waiting ||= translateTree(n, t)));
        else waiting ||= translateTree(r.target, t);
      }
      if (waiting) {
        clearTimeout(retry);
        tries = 0;
        retry = setTimeout(scan, 100);
      }
    });
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: [...ATTRS, "value"],
    });
    const titleObserver = new MutationObserver(() => {
      const en = t(document.title);
      if (en !== null) document.title = en;
    });
    const titleEl = document.querySelector("title");
    if (titleEl)
      titleObserver.observe(titleEl, { childList: true, characterData: true, subtree: true });
    return () => {
      observer.disconnect();
      titleObserver.disconnect();
      clearTimeout(retry);
    };
  }, [active]);
}

export function AdminLanguageProvider({ children }: { children: ReactNode }) {
  // Server HTML is Spanish; the real choice is read once hydrated.
  const lang = useSyncExternalStore<AdminLang>(noSubscribe, readLang, () => "es");
  useEnglish(lang === "en");
  const setLang = (next: AdminLang) => {
    if (next === lang) return;
    document.cookie = `${ADMIN_LANG_COOKIE}=${next}; path=/admin; max-age=31536000; samesite=lax`;
    // A fresh load gives the server-rendered Spanish back, or translates it from the start.
    window.location.reload();
  };
  return <LangContext value={{ lang, setLang }}>{children}</LangContext>;
}

/** ES / EN switch for the top bar. */
export function AdminLanguageSwitch({ className }: { className?: string }) {
  const { lang, setLang } = useAdminLang();
  return (
    <div
      role="group"
      aria-label="Idioma del panel"
      className={cx(
        "inline-flex items-center rounded-lg bg-bg-secondary p-0.5 ring-1 ring-border-secondary ring-inset",
        className,
      )}
      data-no-translate
    >
      {adminLangs.map((l) => (
        <button
          key={l.id}
          type="button"
          lang={l.id}
          title={l.label}
          aria-pressed={lang === l.id}
          onClick={() => setLang(l.id)}
          className={cx(
            "rounded-md px-2 py-1 text-xs font-semibold transition-colors outline-focus-ring focus-visible:outline-2",
            lang === l.id
              ? "bg-bg-primary text-fg-primary shadow-xs ring-1 ring-border-secondary"
              : "text-fg-tertiary hover:text-fg-secondary",
          )}
        >
          {l.short}
        </button>
      ))}
    </div>
  );
}
