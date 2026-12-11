/**
 * One-off: read the public Tripcelona trip pages and write a JSON file that
 * the Binatna admin can import (Admin > Excursiones > Importar).
 *
 *   node scripts/scrape-tripcelona.mjs [out.json]
 *
 * It reads the JSON-LD blocks Google already sees (Product + FAQPage), plus the
 * page title and the visible price/duration facts, so the copy is the owner's
 * own published text, not invented.
 */
import { writeFile } from "node:fs/promises";

const BASE = "https://www.tripcelona.com";
const MEETING_POINT =
  "Arc de Triomf, junto a la Estació del Nord (fuera de la estación), metro L1 Arc de Triomf";
/** Area label for the catalogue filters, per known trip. */
const AREAS = {
  "andorra-la-vella-mercado-de-navidad": "Andorra",
  "carcassonne-ciudad-medieval": "Carcassonne (Francia)",
  "el-canon-del-vero-alquezar-y-la-ruta-de-las-pasarelas": "Alquézar",
  "el-reto-del-pirineo-exploracion-de-queralbs-y-el-mitico-vall-de-nuria": "Pirineo",
  "nieve-la-molina-puigcerda": "La Molina",
  "village-de-noel-le-barcares": "Le Barcarès (Francia)",
  "la-ruta-del-fuego-exploracion-en-fageda-den-jorda-y-castellfollit-de-la-roca": "La Garrotxa",
  "la-magia-rural-de-cataluna-escapada-a-rupit-y-tavertet": "Rupit y Tavertet",
  "el-corazon-salvaje-del-pirineo-aiguestortes-y-el-lago-de-sant-maurici": "Aigüestortes",
};
const out = process.argv[2] ?? "migration/tripcelona-viajes-2026-12-10.json";

function jsonLdBlocks(html) {
  const blocks = [];
  const re = /<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g;
  let m;
  while ((m = re.exec(html))) {
    try {
      const parsed = JSON.parse(m[1]);
      for (const item of Array.isArray(parsed) ? parsed : [parsed]) blocks.push(item);
    } catch {
      /* ignore malformed block */
    }
  }
  return blocks;
}

const text = (html) =>
  html
    .replace(/<script[\s\S]*?<\/script>/g, " ")
    .replace(/<style[\s\S]*?<\/style>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();

async function get(url) {
  const res = await fetch(url, { headers: { "user-agent": "Binatna content import" } });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return { html: await res.text(), url: res.url };
}

async function main() {
  const catalog = await get(`${BASE}/ofertas-de-viajes/`);
  // Next escapes the quotes in the flight payload: match the path itself.
  const links = [
    ...new Set([...catalog.html.matchAll(/\/excursiones\/[a-z0-9-]+/g)].map((m) => m[0])),
  ].sort();
  console.log(`catalog ${catalog.html.length} bytes, ${links.length} links`);

  const tours = [];
  for (const link of links) {
    const slug = link.split("/").pop();
    try {
      const { html, url } = await get(`${BASE}${link}`);
      if (!url.includes(`/excursiones/${slug}`)) {
        console.log(`skip ${slug}: redirected to ${url}`);
        continue; // trip removed from the site
      }
      const blocks = jsonLdBlocks(html);
      const type = (b) => [].concat(b["@type"] ?? []).includes("Product");
      const product = blocks.find(type);
      const faq = blocks.find((b) => [].concat(b["@type"] ?? []).includes("FAQPage"));
      if (!product) {
        console.log(`skip ${slug}: no Product JSON-LD (${blocks.length} blocks)`);
        continue;
      }

      const plain = text(html);
      const duration = plain.match(/Duración[:\s]*([^.]{0,40})/i)?.[1]?.trim() ?? null;
      const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1];
      const title = product.name ?? (h1 ? text(h1) : slug);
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
      // Every photo of the trip: the JSON-LD set first (the cover), then the
      // whole gallery from the media library, in page order.
      const gallery = [
        ...new Set(
          [
            ...html.matchAll(
              /https:\/\/urfxkhyelrwpjpvpsovy\.supabase\.co\/storage\/v1\/object\/public\/media\/library\/[^"\\\s<]+?\.(?:jpe?g|png|webp)/g,
            ),
          ].map((m) => m[0]),
        ),
      ];
      const cover = (Array.isArray(product.image) ? product.image : [product.image])
        .filter((u) => typeof u === "string")
        // Photos shipped with the site are relative paths.
        .map((u) => (u.startsWith("/") ? `${BASE}${u}` : u))
        .filter((u) => u.startsWith("https://"));
      const images = [...new Set([...cover, ...gallery])]
        .slice(0, 20)
        .map((u, i) => ({ url: u, alt: `${title}, foto ${i + 1}` }));

      tours.push({
        slug,
        title,
        summary: product.description ?? null,
        area: AREAS[slug] ?? null,
        durationMinutes: null,
        priceFromCents: departures.length
          ? Math.min(...departures.map((d) => d.priceCents))
          : offers[0]?.price
            ? Math.round(Number(offers[0].price) * 100)
            : null,
        description: product.description ?? null,
        highlights: [],
        inclusions: [],
        exclusions: [],
        packingList: [],
        meetingPoint: MEETING_POINT,
        seoTitle: title,
        seoDescription: product.description?.slice(0, 160) ?? null,
        status: "published",
        sourceUrl: `${BASE}${link}`,
        durationLabel: duration,
        departures,
        itinerary: (product.itinerary?.itemListElement ?? []).map((x) => ({
          title: x.name,
          timeLabel: null,
          body: null,
        })),
        faqs: (faq?.mainEntity ?? []).map((q) => ({
          question: q.name,
          answer: q.acceptedAnswer?.text ?? "",
        })),
        images,
      });
      console.log(`ok ${slug} (${departures.length} dates, ${images.length} photos)`);
    } catch (error) {
      console.error(`fail ${slug}: ${error.message}`);
    }
  }

  await writeFile(out, JSON.stringify({ source: BASE, tours }, null, 2) + "\n");
  console.log(`wrote ${out}: ${tours.length} tours`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
