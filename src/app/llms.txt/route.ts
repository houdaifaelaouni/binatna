import { getPublishedPosts } from "@/lib/content/queries";
import { siteUrl } from "@/lib/seo/site-url";
import { getSiteSettings } from "@/lib/settings";
import { site } from "@/lib/site";
import { getPublishedTours } from "@/lib/tours/queries";

/** llms.txt (llmstxt.org): a plain summary of the site so AI assistants can cite it correctly. */
export async function GET() {
  const base = siteUrl();
  const [tours, posts, s] = await Promise.all([
    getPublishedTours(),
    getPublishedPosts().catch(() => []),
    getSiteSettings(),
  ]);
  const euros = (c: number | null) => (c == null ? "" : ` ${Math.round(c / 100)} € / persona.`);
  const lines = [
    `# ${site.name}`,
    "",
    "> Binatna es una agencia de Barcelona que organiza excursiones de un día en grupo, en autocar, por Cataluña, el Pirineo y Aragón. Salidas los domingos desde Barcelona; también tours a medida para empresas y grupos.",
    "",
    `- Punto de salida: ${s.meetingPoint}`,
    `- WhatsApp (solo mensajes, no atendemos llamadas): ${s.phoneDisplay} (https://wa.me/${s.phoneDisplay.replace(/\D/g, "")})`,
    ...(s.email ? [`- Email: ${s.email}`] : []),
    "- Idiomas de la web: español, inglés, francés, catalán e italiano",
    "",
    "## Excursiones",
    ...tours.map(
      (t) =>
        `- [${t.title}](${base}/excursiones/${t.slug}): ${t.area ?? "Cataluña"}.${euros(t.priceFromCents)}${t.summary ? ` ${t.summary}` : ""}`,
    ),
    "",
    "## Páginas",
    `- [Todas las excursiones y fechas](${base}/ofertas-de-viajes)`,
    `- [Preguntas frecuentes](${base}/preguntas-frecuentes)`,
    `- [Sobre nosotros](${base}/sobre-nosotros)`,
    `- [Contacto](${base}/contactanos)`,
    "",
    "## Blog",
    ...posts.map((p) => `- [${p.title}](${base}/blog/${p.slug})`),
    "",
  ];
  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
