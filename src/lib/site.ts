/**
 * Site-wide shell content. Labels, links and contact data are copied from the
 * live tripcelona.com header/footer (read 2026-11-10). From Sprint 8 (FR-86)
 * contact data moves to the `settings` table so the owner can edit it.
 */

/**
 * Public contact number: WhatsApp messages only, no calls. Change it here only: links, emails,
 * ticket PDFs and the fallback for Admin > Ajustes all derive from it.
 * The production value also lives in the `settings` table (phone/whatsapp).
 */
const PHONE = "+34 664 219 269";
const PHONE_DIGITS = PHONE.replace(/[^\d]/g, "");

export const site = {
  name: "Binatna",
  tagline: "Viaja tranquilo, vive intensamente",
  phoneDisplay: PHONE,
  // WhatsApp only (owner rule 2026-12-05): the number never opens a call.
  phoneHref: `https://wa.me/${PHONE_DIGITS}`,
  whatsappHref: `https://wa.me/${PHONE_DIGITS}`,
  // TODO(PO): branded contact email. The live site shows a personal Gmail,
  // which PRD §5.5 says must be replaced, so no email is published here.
  email: null as string | null,
  // Owner 2026-12-21: every Barcelona departure leaves from here (their own Maps pin).
  meetingPoint: "Parada al lado de Plaça de Catalunya, Barcelona",
  meetingPointMapHref: "https://maps.app.goo.gl/wYhPp2Zf6cc6NRmq7",
  // Owner 2026-12-23: general departure line (home, contact, footer, llms.txt) names both stops.
  departureSummary: "Barcelona (Plaça de Catalunya) y Mataró (Estación de Servicio Repsol)",
  // Owner 2026-12-23: every trip leaves from these two points, new trips included.
  defaultPickupPoints: [
    "Barcelona · 08:00 · Parada al lado de Plaça de Catalunya · https://maps.app.goo.gl/wYhPp2Zf6cc6NRmq7",
    "Mataró · 08:30 · Estación de Servicio Repsol · https://maps.app.goo.gl/Nk1y1NT7q3uqTP1o6",
  ],
} as const;

export type NavItem = { label: string; href: string; children?: NavItem[] };

export const primaryNav: NavItem[] = [
  { label: "Inicio", href: "/" },
  { label: "Viajes", href: "/ofertas-de-viajes" },
  { label: "Sobre nosotros", href: "/sobre-nosotros" },
  { label: "Blog", href: "/blog" },
  { label: "FAQ", href: "/preguntas-frecuentes" },
  { label: "Contáctanos", href: "/contactanos" },
];

/** Hero search destinations, mapped to catalog area filters. */
export const destinations = [
  { label: "Andorra y Grandvalira", area: "andorra" },
  { label: "Montserrat", area: "montserrat" },
  { label: "Costa Brava", area: "costa-brava" },
  { label: "Girona", area: "girona" },
  { label: "Pirineo", area: "pirineo" },
] as const;

export const footerColumns: { title: string; links: { label: string; href: string }[] }[] = [
  {
    title: "Destinos",
    links: [
      { label: "Andorra", href: "/ofertas-de-viajes?area=andorra" },
      { label: "Montserrat", href: "/ofertas-de-viajes?area=montserrat" },
      { label: "Costa Brava", href: "/ofertas-de-viajes?area=costa-brava" },
      { label: "Girona", href: "/ofertas-de-viajes?area=girona" },
    ],
  },
  {
    title: "Reservas",
    links: [
      { label: "Todos los viajes", href: "/ofertas-de-viajes" },
      { label: "Mi reserva", href: "/reservar" },
    ],
  },
  {
    title: "Binatna",
    links: [
      { label: "Inicio", href: "/" },
      { label: "Sobre nosotros", href: "/sobre-nosotros" },
      { label: "Blog", href: "/blog" },
    ],
  },
  {
    title: "Ayuda",
    links: [
      { label: "Preguntas frecuentes", href: "/preguntas-frecuentes" },
      { label: "Contáctanos", href: "/contactanos" },
      { label: "Cancelación y devoluciones", href: "/politica-de-devoluciones" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Política de privacidad", href: "/politica-de-privacidad" },
      { label: "Condiciones de contratación", href: "/condiciones-de-contratacion" },
      { label: "Política de cookies", href: "/politica-de-cookies" },
      { label: "Aviso legal", href: "/aviso-legal" },
    ],
  },
];
