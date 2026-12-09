import { adminEn } from "./en";

/** Languages of the admin panel. Spanish is the source text. */
export type AdminLang = "es" | "en";
export const ADMIN_LANG_COOKIE = "admin_lang";
export const adminLangs: { id: AdminLang; label: string; short: string }[] = [
  { id: "es", label: "Español", short: "ES" },
  { id: "en", label: "English", short: "EN" },
];

const L = "\\p{L}";
const MONTHS_FULL: Record<string, string> = {
  enero: "January",
  febrero: "February",
  marzo: "March",
  abril: "April",
  mayo: "May",
  junio: "June",
  julio: "July",
  agosto: "August",
  septiembre: "September",
  octubre: "October",
  noviembre: "November",
  diciembre: "December",
};
const MONTHS_SHORT: Record<string, string> = {
  ene: "Jan",
  feb: "Feb",
  mar: "Mar",
  abr: "Apr",
  may: "May",
  jun: "Jun",
  jul: "Jul",
  ago: "Aug",
  sept: "Sep",
  sep: "Sep",
  oct: "Oct",
  nov: "Nov",
  dic: "Dec",
};
const DAYS_FULL: Record<string, string> = {
  lunes: "Monday",
  martes: "Tuesday",
  miércoles: "Wednesday",
  jueves: "Thursday",
  viernes: "Friday",
  sábado: "Saturday",
  domingo: "Sunday",
};
const DAYS_SHORT: Record<string, string> = {
  lun: "Mon",
  mar: "Tue",
  mié: "Wed",
  jue: "Thu",
  vie: "Fri",
  sáb: "Sat",
  dom: "Sun",
};
const MONTHS = { ...MONTHS_SHORT, ...MONTHS_FULL };
const DAYS = { ...DAYS_SHORT, ...DAYS_FULL };
const alt = (o: Record<string, string>) =>
  Object.keys(o)
    .sort((a, b) => b.length - a.length)
    .join("|");

// "6 de diciembre", "27 dic", "Diciembre de 2026", "dom, 27 dic", "domingo, 6 de diciembre".
const dayMonth = new RegExp(`(\\d{1,2})\\s+(?:de\\s+)?(${alt(MONTHS)})\\.?(?![${L}])`, "giu");
const monthYear = new RegExp(`(?<![${L}])(${alt(MONTHS)})\\.?\\s+(?:de\\s+)?(\\d{4})`, "giu");
const weekday = new RegExp(`(?<![${L}])(${alt(DAYS)})\\.?(?=,?\\s*\\d)`, "giu");
const year =
  /(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|[A-Z][a-z]+ber|January|February|March|April|June|July|August)\s+de\s+(\d{4})/g;

const pick = (o: Record<string, string>, k: string) => o[k.toLowerCase()];

/** Spanish dates as Intl writes them ("dom, 27 dic") -> English ("Sun, 27 Dec"). */
export function translateDates(text: string): string {
  if (!/\d/.test(text)) return text;
  return text
    .replace(dayMonth, (_, d: string, m: string) => `${d} ${pick(MONTHS, m) ?? m}`)
    .replace(monthYear, (_, m: string, y: string) => `${pick(MONTHS, m) ?? m} ${y}`)
    .replace(weekday, (w: string, d: string) => pick(DAYS, d) ?? w)
    .replace(year, "$1 $2");
}

type Pattern = { re: RegExp; vars: string[]; out: string };

/** Entries with {placeholders} ("Añadir uno ({label})") become regexes. */
function compilePatterns(dict: Record<string, string>): Pattern[] {
  const out: Pattern[] = [];
  for (const [es, en] of Object.entries(dict)) {
    if (!/\{\w+\}/.test(es)) continue;
    const vars: string[] = [];
    const src = es
      .split(/(\{\w+\})/)
      .map((part) => {
        const m = /^\{(\w+)\}$/.exec(part);
        if (!m) return part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        vars.push(m[1]);
        return "(.+?)";
      })
      .join("");
    out.push({ re: new RegExp(`^${src}$`, "u"), vars, out: en });
  }
  return out;
}

export type Translator = (text: string) => string | null;

/**
 * Builds a function that returns the English for one piece of on-screen
 * Spanish (a text node or an attribute), or null when there is nothing to
 * change. Whitespace around the text is kept. Tries, in order: the exact
 * text, dates, " · "-separated parts, the text with its numbers as {n}, and
 * {placeholder} patterns.
 */
export function createTranslator(dict: Record<string, string> = adminEn): Translator {
  const patterns = compilePatterns(dict);

  const core = (text: string, depth = 0): string | null => {
    const exact = dict[text];
    if (exact !== undefined) return exact;

    const dated = translateDates(text);
    if (dated !== text) return core(dated, depth + 1) ?? dated;

    if (depth < 3 && text.includes(" · ")) {
      const parts = text.split(" · ");
      const done = parts.map((p) => core(p.trim(), depth + 1) ?? p);
      if (done.some((p, i) => p !== parts[i])) return done.join(" · ");
    }

    const nums = text.match(/\d+(?:[.,]\d+)*/g);
    if (nums) {
      const tpl = dict[text.replace(/\d+(?:[.,]\d+)*/g, "{n}")];
      if (tpl !== undefined) {
        let i = 0;
        return tpl.replace(/\{n\}/g, () => nums[i++] ?? "");
      }
    }

    for (const p of patterns) {
      const m = p.re.exec(text);
      if (!m) continue;
      return p.out.replace(/\{(\w+)\}/g, (all, k: string) => {
        const idx = p.vars.indexOf(k);
        if (idx < 0) return all;
        // A captured piece may itself be admin text ("avisarme por email").
        const part = m[idx + 1];
        return depth < 3 ? (core(part, depth + 1) ?? part) : part;
      });
    }
    return null;
  };

  return (raw) => {
    const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(raw);
    if (!m || !/\p{L}/u.test(m[2])) return null;
    const text = m[2].replace(/\s+/g, " ");
    const en = core(text);
    return en === null || en === text ? null : `${m[1]}${en}${m[3]}`;
  };
}

/** Rough check used in development to log admin texts that still lack English. */
export const looksSpanish = (text: string) =>
  /[áéíóúñ¿¡]|(?<!\p{L})(de|la|las|los|el|del|para|sin|con|una?|por|hay|que|todas?)(?!\p{L})/iu.test(
    text,
  );
