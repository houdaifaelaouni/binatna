/**
 * One-off: build the Binatna tour import file from the public Tripcelona pages.
 * Reads the JSON-LD (title, price, photos) and the visible sections (intro,
 * "Qué incluye", "No incluye", "Qué llevar", "Bueno saber"), plus the gallery
 * captions used as photo alt text.
 *
 *   node scripts/build-tours-file.mjs
 */
import { readFile, writeFile } from "node:fs/promises";

const BASE = "https://www.tripcelona.com";
const OUT = "migration/binatna-viajes.json";
const MEETING_POINT =
  "Arc de Triomf, junto a la Estació del Nord (C/ d'Alí Bei 80, 08013 Barcelona), fuera de la estación. Metro L1 Arc de Triomf.";

const SLUGS = [
  ["andorra-la-vella-mercado-de-navidad", "Andorra"],
  ["carcassonne-ciudad-medieval", "Carcassonne (Francia)"],
  ["el-canon-del-vero-alquezar-y-la-ruta-de-las-pasarelas", "Alquézar"],
  ["el-reto-del-pirineo-exploracion-de-queralbs-y-el-mitico-vall-de-nuria", "Pirineo"],
  ["nieve-la-molina-puigcerda", "La Molina"],
];

/** Better alt text for galleries the owner uploaded with one-word captions. */
const ALT_FIX = {
  "andorra-la-vella-mercado-de-navidad": [
    "Esquiadores en las pistas de Grandvalira, con montañas nevadas al fondo",
    "Plaza de Andorra la Vella con el monumento de la Dama de Gel",
    "Paseo junto al río Valira y edificios del centro de Andorra la Vella",
    "Mercado de Navidad de Andorra la Vella con casetas iluminadas",
    "Iglesia de Sant Esteve y casas de piedra del casco antiguo de Andorra la Vella",
    "Viajeros junto a las pistas, con edificios de montaña al fondo",
    "Esquiadores en la nieve junto a una valla de la estación",
    "Pistas de Grandvalira bajo un cielo azul y sol",
    "Río Valira entre rocas, con el puente y las casas al fondo",
    "Esquiadores y paseantes en la nieve de Grandvalira",
    "Pinos y acceso a la estación de esquí de Grandvalira",
  ],
  "nieve-la-molina-puigcerda": [
    "Telesilla y esquiadores en la pista de La Molina",
    "Zona de la estación de La Molina con esquiadores y montañas al fondo",
    "Picos nevados del Pirineo sobre un barranco de roca rojiza",
    "Cresta de montaña nevada con pinos en el Pirineo",
    "Pico nevado del Pirineo visto entre pinos",
    "Esquiadores en la nieve junto a la estación de La Molina",
  ],
};

function toText(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/g, " ")
    .replace(/<style[\s\S]*?<\/style>/g, " ")
    .replace(/<h[1-4][^>]*>([\s\S]*?)<\/h[1-4]>/g, (_, x) => `\n## ${strip(x)}\n`)
    .replace(/<\/li>/g, "\n- ")
    .replace(/<\/(p|ul|section|div)>/g, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n");
}

function strip(x) {
  return x
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

/** Lines of a labelled block, stopped by the next "## " heading. */
function block(text, label) {
  const start = text.indexOf(`\n${label}\n`);
  if (start < 0) return [];
  const rest = text.slice(start + label.length + 2);
  const end = rest.search(/\n## /);
  return (end < 0 ? rest : rest.slice(0, end))
    .split("\n")
    .map((l) => l.replace(/^- /, "").trim())
    .filter(Boolean);
}

function section(text, heading) {
  const start = text.indexOf(`## ${heading}\n`);
  if (start < 0) return [];
  const rest = text.slice(start + heading.length + 4);
  const end = rest.search(/\n## /);
  return (end < 0 ? rest : rest.slice(0, end))
    .split("\n")
    .map((l) => l.replace(/^- /, "").trim())
    .filter((l) => l && !/^\d+ \/ \d+$/.test(l));
}

function galleryImages(html) {
  const block = html.match(/<ul aria-label="Fotos:[^"]*"[\s\S]*?<\/ul>/)?.[0] ?? "";
  const out = [];
  for (const item of block.matchAll(/<img[^>]+>/g)) {
    const tag = item[0];
    const alt = (tag.match(/alt="([^"]*)"/)?.[1] ?? "").replace(/&amp;/g, "&");
    let src = (tag.match(/src="([^"]*)"/)?.[1] ?? "").replace(/&amp;/g, "&");
    if (src.startsWith("/_next/image")) {
      src = new URL(`https://x${src}`).searchParams.get("url") ?? "";
    }
    if (src.startsWith("/")) src = `${BASE}${src}`;
    if (/^https?:/.test(src)) out.push({ url: src, alt });
  }
  return out;
}

function jsonLd(html) {
  const blocks = [];
  const re = /<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g;
  let m;
  while ((m = re.exec(html))) {
    try {
      const parsed = JSON.parse(m[1]);
      for (const item of Array.isArray(parsed) ? parsed : [parsed]) blocks.push(item);
    } catch {
      /* skip */
    }
  }
  return blocks;
}

const types = (b) => [].concat(b["@type"] ?? []);

async function build() {
  const tours = [];
  for (const [slug, area] of SLUGS) {
    const res = await fetch(`${BASE}/excursiones/${slug}`);
    if (!res.ok) throw new Error(`${res.status} ${slug}`);
    const html = await res.text();
    const blocks = jsonLd(html);
    const product = blocks.find((b) => types(b).includes("Product"));
    const faq = blocks.find((b) => types(b).includes("FAQPage"));
    if (!product) throw new Error(`no Product JSON-LD: ${slug}`);
    const text = toText(html);
    const title = product.name;

    const offers = (Array.isArray(product.offers) ? product.offers : [product.offers]).filter(
      Boolean,
    );
    const departures = offers
      .filter((o) => o.availabilityStarts && o.price)
      .map((o) => ({
        startsAt: o.availabilityStarts,
        priceCents: Math.round(Number(o.price) * 100),
        capacity: o.inventoryLevel?.value ?? 50,
      }));

    // Photos: the gallery list on the page (<ul aria-label="Fotos: ...">),
    // so the order and the alt text are the ones the owner wrote.
    const photos = galleryImages(html);
    const urls = photos.map((p) => p.url);

    // Gallery captions sit between the "Mostrar las N fotos" button and the price.
    const caps = (() => {
      const i = text.indexOf("Mostrar las");
      const j = text.indexOf("Pago seguro", i);
      return text
        .slice(i, j)
        .split("\n")
        .map((l) =>
          l
            .replace(/^- /, "")
            .trim()
            .replace(/\s*·\s*©.*$/, ""),
        )
        .filter(
          (l) =>
            l &&
            l.length > 8 &&
            !/^Mostrar las|Pago seguro|Confirmación|€/.test(l) &&
            !/^[a-záéíóúñ]+, \d{1,2} de /i.test(l),
        );
    })();
    const fix = ALT_FIX[slug];
    const images = photos.map((p, i) => ({
      url: p.url,
      alt: fix?.[i] ?? p.alt ?? caps[i] ?? (i === 0 ? `${title}` : `${area}: imagen del viaje`),
    }));

    const descSection = section(text, "Sobre el destino");
    const intro = section(text, "Qué vas a vivir").filter((l) => l.length > 25);
    const description = (descSection.length ? descSection : intro).join("\n\n");
    // "Bueno saber": the useful facts the owner writes for each trip.
    const highlights = section(text, "Bueno saber").filter((l) => l.length > 10 && l.length < 200);

    tours.push({
      slug,
      title,
      subtitle: product.description ?? null,
      area,
      durationMinutes: null,
      priceFromCents: departures.length ? Math.min(...departures.map((d) => d.priceCents)) : null,
      summary: product.description ?? null,
      description:
        description ||
        (Array.isArray(product.itinerary?.itemListElement)
          ? product.itinerary.itemListElement.map((x) => x.name).join(". ")
          : null),
      highlights: highlights.slice(0, 8),
      inclusions: section(text, "Qué incluye"),
      exclusions: section(text, "No incluye"),
      packingList: section(text, "Qué llevar"),
      meetingPoint: MEETING_POINT,
      priceNote: null,
      seoTitle: null,
      seoDescription: null,
      status: "published",
      departures,
      itinerary: (product.itinerary?.itemListElement ?? []).map((x) => ({
        timeLabel: null,
        title: x.name,
        body: null,
      })),
      faqs: (faq?.mainEntity ?? []).map((q) => ({
        question: q.name,
        answer: q.acceptedAnswer?.text ?? "",
      })),
      images,
    });
    console.log(
      `ok ${slug}: desc ${description.length} chars, inc ${tours.at(-1).inclusions.length}, pack ${tours.at(-1).packingList.length}, photos ${images.length}`,
    );
  }

  // The owner's Andorra gallery has 11 real photos, but the page only renders
  // four of them. Keep the full set with the alt text written from the photos.
  const old = JSON.parse(await readFile("migration/tripcelona-viajes-2026-12-10.json", "utf8"));
  const andorraOld = old.tours.find((t) => t.slug === "andorra-la-vella-mercado-de-navidad");
  const andorra = tours.find((t) => t.slug === "andorra-la-vella-mercado-de-navidad");
  if (andorraOld && andorra) {
    andorra.images = ALT_FIX["andorra-la-vella-mercado-de-navidad"]
      .map((alt, i) => ({ url: andorraOld.images[i]?.url, alt }))
      .filter((img) => img.url);
  }

  const barcares = JSON.parse(await readFile("migration/barcares-village-de-noel.json", "utf8"));
  const all = [...tours, ...barcares.tours];
  await writeFile(
    OUT,
    JSON.stringify({ source: `${BASE} + Binatna content files`, tours: all }, null, 2) + "\n",
  );
  console.log(`wrote ${OUT}: ${all.length} tours`);
}

build().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
