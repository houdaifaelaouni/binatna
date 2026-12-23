/**
 * Texts and links the owner edits from the admin (home page, menu, footer).
 * Pure helpers shared by the public site and the admin forms: defaults,
 * parsing of the simple text formats the forms use, and the reverse.
 * Stored in the `settings` table; anything missing falls back to the defaults
 * below, which are the texts the site launched with.
 */
import { safeHref } from "@/lib/content/rich-text";
import { footerColumns, primaryNav, site } from "@/lib/site";

export type Pair = { title: string; body: string };
export type NavLink = { label: string; href: string; children?: NavLink[] };
export type FooterColumn = { title: string; links: { label: string; href: string }[] };

export type HomeContent = {
  heroTitle: string;
  heroLead: string;
  whyTitle: string;
  reasons: Pair[];
  stepsTitle: string;
  steps: Pair[];
  groupsTitle: string;
  groupPoints: string[];
  seoTitle: string;
  seoDescription: string;
};

export const HOME_DEFAULTS: HomeContent = {
  heroTitle: "Viaja tranquilo, vive intensamente",
  heroLead:
    "Excursiones de un día desde Barcelona pensadas para nuestra comunidad: Andorra, el Pirineo y el sur de Francia. Tú eliges destino; nosotros ponemos el autocar, el guía y la logística.",
  whyTitle: "Tú disfrutas del día, nosotros nos ocupamos del resto",
  reasons: [
    {
      title: "Sin coche ni aparcamiento",
      body: "Autocar de ida y vuelta desde el centro de Barcelona.",
    },
    {
      title: "Hablamos tu idioma",
      body: "Te atendemos en árabe, darija, español y francés, por WhatsApp y en el viaje.",
    },
    {
      title: "Dos puntos de salida",
      body: "Salimos de Barcelona (parada al lado de Plaça de Catalunya) y de Mataró (Estación de Servicio Repsol).",
    },
    {
      title: "Vuelves el mismo día",
      body: "Salidas en fin de semana, con regreso a Barcelona al final del día.",
    },
    {
      title: "Reserva en dos minutos",
      body: "Pagas una parte online con tarjeta y el resto en efectivo al subir al autocar. Confirmación por email al momento.",
    },
    {
      title: "También para grupos",
      body: "Empresas, colegios o amigos: preparamos un tour a medida.",
    },
  ],
  stepsTitle: "Reservar es muy fácil",
  steps: [
    { title: "Elige tu excursión", body: "Mira las próximas salidas y elige fecha." },
    {
      title: "Reserva online",
      body: "Indica cuántas personas sois y paga la parte online con tarjeta.",
    },
    { title: "Recibe la confirmación", body: "Te llega por email con todos los detalles." },
    { title: "¡A disfrutar!", body: "Te esperamos en el punto de salida el día de la excursión." },
  ],
  groupsTitle: "¿Organizas una salida en grupo?",
  groupPoints: [
    "Fecha y destino a vuestra medida",
    "Autocar y guía para todo el grupo",
    "Presupuesto sin compromiso",
  ],
  seoTitle: "Excursiones de un día desde Barcelona | Binatna",
  seoDescription:
    "Excursiones de un día en autocar desde Barcelona y Mataró: Andorra, Pirineo y sur de Francia. Viajes en grupo en árabe, español y francés. Reserva online.",
};

export const HOME_LIMITS = { reasons: [2, 8], steps: [3, 6], groupPoints: [1, 6] } as const;

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string };
const fail = (error: string): { ok: false; error: string } => ({ ok: false, error });
const lines = (text: string) =>
  text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

// "Title | text" lines ----------------------------------------------------------

export function parsePairs(
  text: string,
  what: string,
  [min, max]: readonly [number, number],
): Parsed<Pair[]> {
  const out: Pair[] = [];
  for (const line of lines(text)) {
    const [title, ...rest] = line.split("|");
    const body = rest.join("|").trim();
    if (!title.trim() || !body)
      return fail(`${what}: cada línea debe ser «Título | texto». Revisa: «${line.slice(0, 40)}».`);
    if (title.trim().length > 80 || body.length > 240)
      return fail(`${what}: «${title.trim().slice(0, 30)}» es demasiado largo.`);
    out.push({ title: title.trim(), body });
  }
  if (out.length < min || out.length > max)
    return fail(`${what}: pon entre ${min} y ${max} líneas (ahora ${out.length}).`);
  return { ok: true, value: out };
}

export const pairsToText = (pairs: Pair[]) => pairs.map((p) => `${p.title} | ${p.body}`).join("\n");

export function parseList(
  text: string,
  what: string,
  [min, max]: readonly [number, number],
): Parsed<string[]> {
  const out = lines(text);
  if (out.some((l) => l.length > 160)) return fail(`${what}: hay una línea demasiado larga.`);
  if (out.length < min || out.length > max)
    return fail(`${what}: pon entre ${min} y ${max} líneas (ahora ${out.length}).`);
  return { ok: true, value: out };
}

/** Merge stored JSON over the defaults, keeping only well-formed values. */
export function homeFromValue(raw: unknown): HomeContent {
  const v = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const str = (k: keyof HomeContent) =>
    typeof v[k] === "string" && (v[k] as string).trim() ? (v[k] as string).trim() : null;
  const pairs = (k: "reasons" | "steps") => {
    const a = v[k];
    if (!Array.isArray(a)) return null;
    const ok = a.filter(
      (p): p is Pair =>
        !!p && typeof p.title === "string" && typeof p.body === "string" && !!p.title && !!p.body,
    );
    return ok.length >= HOME_LIMITS[k][0] ? ok : null;
  };
  const points = Array.isArray(v.groupPoints)
    ? v.groupPoints.filter((p): p is string => typeof p === "string" && !!p.trim())
    : [];
  return {
    heroTitle: str("heroTitle") ?? HOME_DEFAULTS.heroTitle,
    heroLead: str("heroLead") ?? HOME_DEFAULTS.heroLead,
    whyTitle: str("whyTitle") ?? HOME_DEFAULTS.whyTitle,
    reasons: pairs("reasons") ?? HOME_DEFAULTS.reasons,
    stepsTitle: str("stepsTitle") ?? HOME_DEFAULTS.stepsTitle,
    steps: pairs("steps") ?? HOME_DEFAULTS.steps,
    groupsTitle: str("groupsTitle") ?? HOME_DEFAULTS.groupsTitle,
    groupPoints: points.length ? points : HOME_DEFAULTS.groupPoints,
    seoTitle: str("seoTitle") ?? HOME_DEFAULTS.seoTitle,
    seoDescription: str("seoDescription") ?? HOME_DEFAULTS.seoDescription,
  };
}

// Menu: "Label | /link" lines, "- " in front of a submenu entry ------------------

function parseLink(line: string, what: string): Parsed<{ label: string; href: string }> {
  const [label, ...rest] = line.split("|");
  const href = safeHref(rest.join("|").trim());
  if (!label.trim() || !href)
    return fail(
      `${what}: cada línea debe ser «Texto | enlace» (con / o https://). Revisa: «${line.slice(0, 40)}».`,
    );
  if (label.trim().length > 60)
    return fail(`${what}: «${label.trim().slice(0, 30)}» es demasiado largo.`);
  return { ok: true, value: { label: label.trim(), href } };
}

export function parseNav(text: string): Parsed<NavLink[]> {
  const items: NavLink[] = [];
  for (const line of lines(text)) {
    const sub = line.startsWith("-");
    const r = parseLink(sub ? line.replace(/^-\s*/, "") : line, "Menú");
    if (!r.ok) return r;
    if (sub) {
      const parent = items.at(-1);
      if (!parent) return fail("Menú: un enlace con «-» debe ir debajo de otro enlace.");
      (parent.children ??= []).push(r.value);
    } else items.push(r.value);
  }
  if (items.length < 2 || items.length > 8)
    return fail("Menú: pon entre 2 y 8 enlaces principales.");
  if (items.some((i) => (i.children?.length ?? 0) > 8))
    return fail("Menú: máximo 8 enlaces por submenú.");
  return { ok: true, value: items };
}

export const navToText = (nav: NavLink[]) =>
  nav
    .flatMap((i) => [
      `${i.label} | ${i.href}`,
      ...(i.children ?? []).map((c) => `- ${c.label} | ${c.href}`),
    ])
    .join("\n");

// Footer: "# Column title" then "Label | /link" lines ----------------------------

export function parseFooter(text: string): Parsed<FooterColumn[]> {
  const cols: FooterColumn[] = [];
  for (const line of lines(text)) {
    if (line.startsWith("#")) {
      const title = line.replace(/^#+\s*/, "").trim();
      if (!title || title.length > 40)
        return fail("Pie: el título de cada columna es obligatorio (máximo 40 caracteres).");
      cols.push({ title, links: [] });
      continue;
    }
    const col = cols.at(-1);
    if (!col) return fail("Pie: empieza cada columna con una línea «# Título».");
    const r = parseLink(line, "Pie");
    if (!r.ok) return r;
    col.links.push(r.value);
  }
  if (cols.length < 1 || cols.length > 6) return fail("Pie: pon entre 1 y 6 columnas.");
  if (cols.some((c) => c.links.length < 1 || c.links.length > 10))
    return fail("Pie: cada columna necesita entre 1 y 10 enlaces.");
  return { ok: true, value: cols };
}

export const footerToText = (cols: FooterColumn[]) =>
  cols
    .map((c) => [`# ${c.title}`, ...c.links.map((l) => `${l.label} | ${l.href}`)].join("\n"))
    .join("\n\n");

export function navFromValue(raw: unknown): NavLink[] {
  if (!Array.isArray(raw)) return primaryNav;
  const ok = raw.filter(
    (i): i is NavLink => !!i && typeof i.label === "string" && safeHref(i.href) !== null,
  );
  return ok.length >= 2 ? ok : primaryNav;
}

export function footerFromValue(raw: unknown): FooterColumn[] {
  if (!Array.isArray(raw)) return footerColumns;
  const ok = raw.filter(
    (c): c is FooterColumn =>
      !!c && typeof c.title === "string" && Array.isArray(c.links) && c.links.length > 0,
  );
  return ok.length ? ok : footerColumns;
}
