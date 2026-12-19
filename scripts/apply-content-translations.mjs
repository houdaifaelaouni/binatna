/**
 * Applies the trip content translations (Arabic, French, English) stored in
 * migration/content-translations/*.json to the content_translations table.
 *
 *   node scripts/apply-content-translations.mjs
 *
 * Reads the Spanish source from the live database to check the shape (same
 * tours, same number of stops, photos and questions) before writing. Needs
 * the Supabase service role key: set servicekey or SUPABASE_SERVICE_ROLE_KEY.
 * Safe to run again: rows are upserted.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://npuznsfkdnlyykbyynbu.supabase.co";
const KEY = process.env.servicekey || process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!KEY) {
  console.error("Missing service key (servicekey or SUPABASE_SERVICE_ROLE_KEY).");
  process.exit(1);
}
const headers = { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" };
const get = async (q) => {
  const res = await fetch(`${URL}/rest/v1/${q}`, { headers });
  if (!res.ok) throw new Error(`${q}: ${res.status} ${await res.text()}`);
  return res.json();
};

const [tours, itinerary, faqs, images] = await Promise.all([
  get("tours?select=*&order=slug"),
  get("tour_itinerary?select=*&order=sort_order"),
  get("tour_faqs?select=*&order=sort_order"),
  get("tour_images?select=id,tour_id,alt,sort_order&order=tour_id,sort_order"),
]);

const doc = (paragraphs) => ({
  type: "doc",
  content: paragraphs.map((text) => ({
    type: "paragraph",
    content: [{ type: "text", text }],
  })),
});

const dir = path.join(process.cwd(), "migration", "content-translations");
const locales = ["ar", "fr", "en"];
const rows = [];

for (const locale of locales) {
  const tr = JSON.parse(await readFile(path.join(dir, `${locale}.json`), "utf8"));
  for (const tour of tours) {
    const t = tr[tour.slug];
    if (!t) throw new Error(`${locale}: missing tour ${tour.slug}`);
    const stops = itinerary
      .filter((r) => r.tour_id === tour.id)
      .sort((a, b) => a.sort_order - b.sort_order);
    const questions = faqs
      .filter((r) => r.tour_id === tour.id)
      .sort((a, b) => a.sort_order - b.sort_order);
    const alts = images.filter((r) => r.tour_id === tour.id);
    if (t.image_alt?.length !== alts.length)
      throw new Error(
        `${locale}/${tour.slug}: ${t.image_alt?.length} image alts, expected ${alts.length}`,
      );
    if (t.itinerary?.length !== stops.length)
      throw new Error(
        `${locale}/${tour.slug}: ${t.itinerary?.length} stops, expected ${stops.length}`,
      );
    if (t.faqs?.length !== questions.length)
      throw new Error(
        `${locale}/${tour.slug}: ${t.faqs?.length} faqs, expected ${questions.length}`,
      );

    const push = (entity, entity_id, field, value) =>
      rows.push({ entity, entity_id, locale, field, value });
    const fields = {
      title: t.title,
      area: t.area,
      summary: t.summary,
      description: doc(t.description),
      highlights: t.highlights,
      inclusions: t.inclusions,
      exclusions: t.exclusions,
      packing_list: t.packing_list,
      meeting_point: t.meeting_point,
      image_alt: t.image_alt,
    };
    if (tour.seo_title && t.seo_title) fields.seo_title = t.seo_title;
    if (tour.seo_description && t.seo_description) fields.seo_description = t.seo_description;
    if (tour.price_note && t.price_note) fields.price_note = t.price_note;
    for (const [field, value] of Object.entries(fields)) {
      if (value === undefined || value === null) continue;
      push("tour", tour.id, field, value);
    }
    stops.forEach((stop, i) => {
      const s = t.itinerary[i];
      if (s.title) push("tour_itinerary", stop.id, "title", s.title);
      if (stop.body && s.body) push("tour_itinerary", stop.id, "body", s.body);
      if (stop.time_label && s.time_label)
        push("tour_itinerary", stop.id, "time_label", s.time_label);
    });
    questions.forEach((faq, i) => {
      const q = t.faqs[i];
      push("tour_faq", faq.id, "question", q.question);
      push("tour_faq", faq.id, "answer", q.answer);
    });
  }
}

console.log(`Upserting ${rows.length} translation rows…`);
for (let i = 0; i < rows.length; i += 100) {
  const chunk = rows.slice(i, i + 100);
  const res = await fetch(
    `${URL}/rest/v1/content_translations?on_conflict=entity,entity_id,locale,field`,
    {
      method: "POST",
      headers: { ...headers, Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify(chunk),
    },
  );
  if (!res.ok) throw new Error(`upsert failed: ${res.status} ${await res.text()}`);
}
console.log("Done.");
