/**
 * Team access (same model as Tripcelona): the one place that says which
 * admin areas exist and which page belongs to which area.
 *
 * - An area = one sidebar page of the admin.
 * - Owners see everything. Team members see the areas in profiles.admin_access.
 * - Payment keys, team, settings and the finance dashboard are owner-only and
 *   can never be assigned.
 * - A new admin page later = add its area here (AREAS) and to the nav.
 *
 * The database mirrors this with has_admin_access(...) in the RLS policies
 * (supabase/migrations/20261224000100_team_access.sql).
 *
 * No "server-only": the sidebar (client) reads it too.
 */

export const AREAS = [
  {
    key: "excursiones",
    label: "Excursiones",
    href: "/admin/excursiones",
    hint: "Textos, fotos y programa de los viajes",
  },
  {
    key: "salidas",
    label: "Salidas",
    href: "/admin/salidas",
    hint: "Crear, cambiar o cancelar salidas: fechas, plazas y precios",
  },
  {
    key: "reservas",
    label: "Reservas",
    href: "/admin/reservas",
    hint: "Reservas, listas de pasajeros y billetes",
  },
  {
    key: "pasajeros",
    label: "Listas de pasajeros (solo ver)",
    href: "/admin/pasajeros",
    hint: "Ver las excursiones, la lista de cada viaje, los billetes y la lista del guía. No puede cambiar nada.",
  },
  {
    key: "solicitudes",
    label: "Solicitudes",
    href: "/admin/solicitudes",
    hint: "Peticiones de grupos y mensajes de contacto",
  },
  {
    key: "integraciones",
    label: "Integraciones",
    href: "/admin/integraciones",
    hint: "Google Analytics, Meta Pixel, etiquetas",
  },
  { key: "landings", label: "Landings", href: "/admin/landings", hint: "Páginas de campaña" },
  { key: "inicio", label: "Página de inicio", href: "/admin/inicio", hint: "Textos de la portada" },
  {
    key: "navegacion",
    label: "Menú y pie",
    href: "/admin/navegacion",
    hint: "Menú superior y pie de página",
  },
  { key: "blog", label: "Blog", href: "/admin/blog", hint: "Artículos del blog" },
  {
    key: "paginas",
    label: "Páginas",
    href: "/admin/paginas",
    hint: "Páginas fijas (quiénes somos, legal…)",
  },
  { key: "faqs", label: "Preguntas frecuentes", href: "/admin/faqs", hint: "Preguntas frecuentes" },
  { key: "opiniones", label: "Opiniones", href: "/admin/opiniones", hint: "Opiniones de clientes" },
  { key: "medios", label: "Medios", href: "/admin/medios", hint: "Fotos y archivos" },
  {
    key: "traducciones",
    label: "Traducciones",
    href: "/admin/traducciones",
    hint: "Textos en árabe, darija, francés e inglés",
  },
  {
    key: "actividad",
    label: "Actividad",
    href: "/admin/actividad",
    hint: "Historial de cambios del panel",
  },
  {
    key: "redirecciones",
    label: "Redirecciones",
    href: "/admin/redirecciones",
    hint: "Redirecciones de URLs",
  },
  {
    key: "avisos",
    label: "Avisos",
    href: "/admin/avisos",
    hint: "Alertas automáticas (plazas, ventas)",
  },
] as const;

export type Area = (typeof AREAS)[number]["key"];
export const AREA_KEYS: readonly Area[] = AREAS.map((a) => a.key);

/** Never assignable: only owners open these. */
export const OWNER_ONLY = ["pagos", "equipo", "ajustes", "panel-finanzas"] as const;
export type OwnerOnlyArea = (typeof OWNER_ONLY)[number];

/** What a page or action asks for. */
export type AccessNeed = "any" | "owner" | Area | readonly Area[];

/** Trip board, passenger list, ticket + guide PDFs: full Reservas or view-only Pasajeros. */
export const PASSENGER_VIEW: readonly Area[] = ["pasajeros", "reservas"];

export const isArea = (v: unknown): v is Area =>
  typeof v === "string" && (AREA_KEYS as readonly string[]).includes(v);

export const areaLabel = (a: Area) => AREAS.find((x) => x.key === a)?.label ?? a;

/** Old "editor" accounts (admin_access NULL) keep exactly what they had. */
export const LEGACY_EDITOR_AREAS: readonly Area[] = [
  "excursiones",
  "integraciones",
  "landings",
  "inicio",
  "navegacion",
  "blog",
  "paginas",
  "faqs",
  "opiniones",
  "medios",
  "traducciones",
];

export const TEAM_TITLES = [
  { key: "marketing", label: "Marketing" },
  { key: "atencion", label: "Atención al cliente" },
  { key: "operaciones", label: "Operaciones" },
  { key: "contenido", label: "Contenido" },
  { key: "personalizado", label: "Personalizado" },
] as const;
export type TeamTitle = (typeof TEAM_TITLES)[number]["key"];

export const isTeamTitle = (v: unknown): v is TeamTitle =>
  typeof v === "string" && TEAM_TITLES.some((t) => t.key === v);

export const teamTitleLabel = (t: string | null) =>
  TEAM_TITLES.find((x) => x.key === t)?.label ?? null;

/** Presets: picking a title pre-ticks these; the owner can change them after. */
export const TITLE_PRESETS: Record<TeamTitle, readonly Area[]> = {
  marketing: [
    "integraciones",
    "landings",
    "blog",
    "paginas",
    "faqs",
    "opiniones",
    "medios",
    "redirecciones",
  ],
  atencion: ["reservas", "solicitudes", "opiniones", "faqs"],
  operaciones: ["salidas", "reservas", "excursiones", "avisos"],
  contenido: [
    "excursiones",
    "inicio",
    "navegacion",
    "blog",
    "paginas",
    "faqs",
    "opiniones",
    "medios",
    "traducciones",
  ],
  personalizado: [],
};

/** Keeps only known areas, in AREAS order, without duplicates. */
export function cleanAreas(values: readonly unknown[]): Area[] {
  const set = new Set(values.filter(isArea));
  return AREA_KEYS.filter((a) => set.has(a));
}

/**
 * The area a URL belongs to. "owner" = owner-only page; "any" = every staff
 * account (dashboard, own account, previews, the no-access page).
 */
export function areaForPath(path: string): "any" | "owner" | Area {
  const p = path.replace(/[?#].*$/, "").replace(/\/+$/, "") || "/admin";
  const under = (base: string) => p === base || p.startsWith(`${base}/`);

  if (p === "/admin") return "any";
  if (under("/admin/cuenta") || under("/admin/sin-permiso") || under("/admin/vista-previa"))
    return "any";
  if (
    under("/admin/pagos") ||
    under("/admin/equipo") ||
    under("/admin/ajustes") ||
    under("/admin/importar")
  )
    return "owner";
  // Manual bookings: owner only (owner's rule, 2026-12-24).
  if (under("/admin/reservas/nueva")) return "owner";
  // Trip passenger list + its PDFs: also open to the view-only "pasajeros" area.
  if (under("/admin/pasajeros")) return "pasajeros";
  if (/^\/admin\/exportar\/pasajeros\/[^/]+\/lista$/.test(p)) return "pasajeros";
  // Passenger list of one departure, tickets and their PDFs = Reservas.
  if (p.startsWith("/admin/salidas/")) return "reservas";
  if (under("/admin/billetes")) return "reservas";
  if (under("/admin/exportar/ticket") || /^\/admin\/exportar\/pasajeros\/[^/]+\/pdf$/.test(p))
    return "reservas";
  if (under("/admin/exportar")) return "owner"; // CSV exports
  const hit = AREAS.find((a) => under(a.href));
  return hit ? hit.key : "owner";
}

/** Can someone with these areas (or owner) meet this need? */
export function allows(
  who: { isOwner: boolean; areas: readonly Area[] },
  need: AccessNeed,
): boolean {
  if (who.isOwner) return true;
  if (need === "any") return true;
  if (need === "owner") return false;
  const list = typeof need === "string" ? [need] : need;
  return list.some((a) => who.areas.includes(a));
}
