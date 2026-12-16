import "server-only";

import { randomBytes } from "node:crypto";
import sharp from "sharp";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { sanitizeDoc } from "@/lib/content/rich-text";
import type { Database } from "@/lib/supabase/database.types";

type Db = SupabaseClient<Database>;

const URL_SCHEMA = z
  .string()
  .url()
  .refine((u) => /^https:\/\//.test(u), "Solo enlaces https.");
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);

export const tourFileSchema = z.object({
  source: z.string().optional(),
  tours: z
    .array(
      z.object({
        slug: z.string().regex(SLUG, "URL de excursión no válida."),
        title: z.string().trim().min(3),
        subtitle: z.string().nullish(),
        area: z.string().nullish(),
        durationMinutes: z.number().int().positive().nullish(),
        priceFromCents: z.number().int().nonnegative().nullish(),
        summary: z.string().nullish(),
        /** Plain text: each line becomes a paragraph. */
        description: z.string().nullish(),
        highlights: z.array(z.string()).default([]),
        inclusions: z.array(z.string()).default([]),
        exclusions: z.array(z.string()).default([]),
        packingList: z.array(z.string()).default([]),
        meetingPoint: z.string().nullish(),
        priceNote: z.string().nullish(),
        seoTitle: z.string().nullish(),
        seoDescription: z.string().nullish(),
        status: z.enum(["draft", "published", "archived"]).default("draft"),
        departures: z
          .array(
            z.object({
              startsAt: z.string().datetime({ offset: true }),
              endsAt: z.string().datetime({ offset: true }).nullish(),
              capacity: z.number().int().min(1).max(500).default(50),
              priceCents: z.number().int().positive(),
            }),
          )
          .default([]),
        itinerary: z
          .array(
            z.object({
              timeLabel: z.string().nullish(),
              title: z.string().trim().min(1),
              body: z.string().nullish(),
            }),
          )
          .default([]),
        faqs: z
          .array(z.object({ question: z.string().trim().min(1), answer: z.string().trim().min(1) }))
          .default([]),
        images: z.array(z.object({ url: URL_SCHEMA, alt: z.string().trim().min(1) })).default([]),
      }),
    )
    .min(1, "El archivo no tiene excursiones."),
});

export type TourFile = z.infer<typeof tourFileSchema>;
export type TourFileItem = TourFile["tours"][number];

export type ImportResult = {
  tours: number;
  created: number;
  updated: number;
  departures: number;
  images: number;
  errors: string[];
};

/** Plain text -> Tiptap doc, one paragraph per non-empty line. */
function textToDoc(text: string | null | undefined) {
  if (!text?.trim()) return null;
  const doc = {
    type: "doc",
    content: text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => ({ type: "paragraph", content: [{ type: "text", text: line }] })),
  };
  return sanitizeDoc(JSON.stringify(doc));
}

async function storeRemoteImage(db: Db, slug: string, index: number, url: string, alt: string) {
  // Reuse the copy from an earlier import: same link, same file, no new upload.
  const { data: existing } = await db
    .from("media")
    .select("id, path")
    .eq("bucket", "media")
    .eq("source_url", url)
    .maybeSingle();
  if (existing) return { mediaId: existing.id, path: existing.path };

  const res = await fetch(url, { headers: { "user-agent": "Binatna content import" } });
  if (!res.ok) throw new Error(`foto ${index + 1}: HTTP ${res.status}`);
  const type = (res.headers.get("content-type") ?? "").split(";")[0];
  if (!IMAGE_TYPES.has(type)) throw new Error(`foto ${index + 1}: formato ${type || "?"}`);
  const bytes = Buffer.from(await res.arrayBuffer());
  if (bytes.length > MAX_IMAGE_BYTES) throw new Error(`foto ${index + 1}: más de 10 MB`);
  const out = await sharp(bytes, { failOn: "error" })
    .rotate()
    .resize({ width: 2000, height: 2000, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 80 })
    .toBuffer({ resolveWithObject: true });

  const path = `tours/${slug}/${String(index + 1).padStart(2, "0")}-${randomBytes(3).toString("hex")}.webp`;
  const { error: upErr } = await db.storage
    .from("media")
    .upload(path, out.data, { contentType: "image/webp", cacheControl: "31536000", upsert: true });
  if (upErr) throw new Error(`foto ${index + 1}: ${upErr.message}`);

  const { data, error } = await db
    .from("media")
    .upsert(
      {
        bucket: "media",
        path,
        alt,
        mime: "image/webp",
        width: out.info.width,
        height: out.info.height,
        size_bytes: out.data.length,
        source_url: url,
      },
      { onConflict: "bucket,path" },
    )
    .select("id")
    .single();
  if (error) throw new Error(`foto ${index + 1}: ${error.message}`);
  return { mediaId: data.id, path };
}

/**
 * Upsert tours from a JSON file: content by slug, departures only when the date
 * is new, itinerary/FAQs replaced, and photos copied into Storage.
 */
export async function importTours(db: Db, file: TourFile): Promise<ImportResult> {
  const result: ImportResult = {
    tours: 0,
    created: 0,
    updated: 0,
    departures: 0,
    images: 0,
    errors: [],
  };
  const now = new Date().toISOString();

  for (const tour of file.tours) {
    try {
      const description = textToDoc(tour.description);
      const { data: existing } = await db
        .from("tours")
        .select("id, published_at")
        .eq("slug", tour.slug)
        .maybeSingle();

      const row = {
        slug: tour.slug,
        title: tour.title,
        subtitle: tour.subtitle ?? null,
        area: tour.area ?? null,
        duration_minutes: tour.durationMinutes ?? null,
        price_from_cents: tour.priceFromCents ?? null,
        summary: tour.summary ?? null,
        ...(description ? { description: description as never } : {}),
        highlights: tour.highlights,
        inclusions: tour.inclusions,
        exclusions: tour.exclusions,
        packing_list: tour.packingList,
        meeting_point: tour.meetingPoint ?? null,
        price_note: tour.priceNote ?? null,
        seo_title: tour.seoTitle ?? null,
        seo_description: tour.seoDescription ?? null,
        status: tour.status,
        published_at:
          tour.status === "published" ? (existing?.published_at ?? now) : existing?.published_at,
      };

      let tourId = existing?.id;
      if (tourId) {
        const { error } = await db.from("tours").update(row).eq("id", tourId);
        if (error) throw new Error(error.message);
        result.updated++;
      } else {
        const { data, error } = await db.from("tours").insert(row).select("id").single();
        if (error) throw new Error(error.message);
        tourId = data.id;
        result.created++;
      }

      if (tour.departures.length) {
        const { data, error } = await db
          .from("tour_departures")
          .upsert(
            tour.departures.map((d) => ({
              tour_id: tourId!,
              starts_at: d.startsAt,
              ends_at: d.endsAt ?? null,
              capacity: d.capacity,
              price_cents: d.priceCents,
            })),
            { onConflict: "tour_id,starts_at", ignoreDuplicates: true },
          )
          .select("id");
        if (error) throw new Error(error.message);
        result.departures += data?.length ?? 0;
      }

      if (tour.itinerary.length) {
        await db.from("tour_itinerary").delete().eq("tour_id", tourId);
        const { error } = await db.from("tour_itinerary").insert(
          tour.itinerary.map((item, i) => ({
            tour_id: tourId!,
            sort_order: i + 1,
            time_label: item.timeLabel ?? null,
            title: item.title,
            body: item.body ?? null,
          })),
        );
        if (error) throw new Error(error.message);
      }

      if (tour.faqs.length) {
        await db.from("tour_faqs").delete().eq("tour_id", tourId);
        const { error } = await db.from("tour_faqs").insert(
          tour.faqs.map((item, i) => ({
            tour_id: tourId!,
            sort_order: (i + 1) * 10,
            question: item.question,
            answer: item.answer,
          })),
        );
        if (error) throw new Error(error.message);
      }

      if (tour.images.length) {
        const { data: current } = await db
          .from("tour_images")
          .select("id, storage_path, alt, sort_order, media(source_url)")
          .eq("tour_id", tourId)
          .order("sort_order");

        // Same photos from the same links (a re-import): keep the files and
        // only refresh the alt text. No download, no new copy.
        // The file may drop photos from the end (e.g. a related tour's photo
        // that the scraper caught). Keep the matching rows, remove the rest.
        const prefix =
          !!current &&
          current.length >= tour.images.length &&
          tour.images.every((img, i) => current[i]?.media?.source_url === img.url);
        if (prefix && current) {
          for (const [i, img] of tour.images.entries()) {
            if (current[i].alt !== img.alt) {
              await db
                .from("tour_images")
                .update({ alt: img.alt })
                .eq("tour_id", tourId)
                .eq("storage_path", current[i].storage_path);
            }
          }
          const extra = current.slice(tour.images.length).map((row) => row.id);
          if (extra.length) await db.from("tour_images").delete().in("id", extra);
          result.images += tour.images.length;
          result.tours++;
          continue;
        }

        const stored: { mediaId: string; path: string; alt: string }[] = [];
        for (const [i, image] of tour.images.entries()) {
          try {
            stored.push({
              ...(await storeRemoteImage(db, tour.slug, i, image.url, image.alt)),
              alt: image.alt,
            });
          } catch (error) {
            result.errors.push(`${tour.slug}: ${(error as Error).message}`);
          }
        }
        if (stored.length) {
          await db.from("tour_images").delete().eq("tour_id", tourId);
          const { error } = await db.from("tour_images").insert(
            stored.map((img, i) => ({
              tour_id: tourId!,
              media_id: img.mediaId,
              storage_path: img.path,
              alt: img.alt,
              sort_order: i + 1,
            })),
          );
          if (error) throw new Error(error.message);
          result.images += stored.length;
        }
        if (stored.length) {
          await db.from("tours").update({ hero_image_id: stored[0].mediaId }).eq("id", tourId);
        }
      }

      result.tours++;
    } catch (error) {
      result.errors.push(`${tour.slug}: ${(error as Error).message}`);
    }
  }
  return result;
}

/** Every tour with its dates, plan, FAQs and photo URLs, ready to move between sites. */
export async function exportTours(db: Db): Promise<TourFile> {
  const { data: tours, error } = await db
    .from("tours")
    .select(
      "*, tour_departures(*), tour_itinerary(*), tour_faqs(*), tour_images(*, media(bucket, path, source_url)), media(bucket, path, source_url)",
    )
    .order("title");
  if (error) throw new Error(error.message);

  return {
    source: "binatna",
    tours: (tours ?? []).map((tour) => {
      const row = tour as never as {
        slug: string;
        title: string;
        subtitle: string | null;
        area: string | null;
        duration_minutes: number | null;
        price_from_cents: number | null;
        summary: string | null;
        description: { content?: { type: string; content?: { text?: string }[] }[] } | null;
        highlights: string[];
        inclusions: string[];
        exclusions: string[];
        packing_list: string[];
        meeting_point: string | null;
        price_note: string | null;
        seo_title: string | null;
        seo_description: string | null;
        status: "draft" | "published" | "archived";
        tour_departures: {
          starts_at: string;
          ends_at: string | null;
          capacity: number;
          price_cents: number;
        }[];
        tour_itinerary: {
          time_label: string | null;
          title: string;
          body: string | null;
          sort_order: number;
        }[];
        tour_faqs: { question: string; answer: string; sort_order: number }[];
        tour_images: {
          alt: string | null;
          sort_order: number;
          storage_path: string;
          media: { bucket: string; path: string; source_url: string | null } | null;
        }[];
        media: { bucket: string; path: string; source_url: string | null } | null;
      };
      const text = (row.description?.content ?? [])
        .map((b) =>
          (b.content ?? [])
            .map((t) => t.text ?? "")
            .join("")
            .trim(),
        )
        .filter(Boolean)
        .join("\n");
      const imageUrl = (
        media: { bucket: string; path: string; source_url: string | null } | null,
      ) => {
        if (!media) return null;
        if (media.source_url?.startsWith("https://")) return media.source_url;
        return `${process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""}/storage/v1/object/public/${media.bucket}/${media.path}`;
      };
      const images = [...row.tour_images]
        .sort((a, b) => a.sort_order - b.sort_order)
        .map((img) => ({ url: imageUrl(img.media), alt: img.alt ?? row.title }))
        .filter((img): img is { url: string; alt: string } => !!img.url);

      return {
        slug: row.slug,
        title: row.title,
        subtitle: row.subtitle,
        area: row.area,
        durationMinutes: row.duration_minutes,
        priceFromCents: row.price_from_cents,
        summary: row.summary,
        description: text || null,
        highlights: row.highlights ?? [],
        inclusions: row.inclusions ?? [],
        exclusions: row.exclusions ?? [],
        packingList: row.packing_list ?? [],
        meetingPoint: row.meeting_point,
        priceNote: row.price_note,
        seoTitle: row.seo_title,
        seoDescription: row.seo_description,
        status: row.status,
        departures: row.tour_departures.map((d) => ({
          startsAt: d.starts_at,
          endsAt: d.ends_at,
          capacity: d.capacity,
          priceCents: d.price_cents,
        })),
        itinerary: [...row.tour_itinerary]
          .sort((a, b) => a.sort_order - b.sort_order)
          .map((i) => ({ timeLabel: i.time_label, title: i.title, body: i.body })),
        faqs: [...row.tour_faqs]
          .sort((a, b) => a.sort_order - b.sort_order)
          .map((f) => ({ question: f.question, answer: f.answer })),
        images,
      };
    }),
  };
}
