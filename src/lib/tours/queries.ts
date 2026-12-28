import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import { sanitizeDoc } from "@/lib/content/rich-text";
import { defaultLocale, type Locale } from "@/lib/i18n/config";
import { loadOverlay, str, strList } from "@/lib/i18n/overlay";
import { mediaUrl } from "./media";
import { pickupList } from "@/lib/booking/pickup";
import { destinationPhotos } from "@/lib/photos/library";
import type { Departure, TourDetail, TourImage, TourSummary } from "./types";

/** Cache tag every tour read carries; admin publishes call revalidateTag(TOURS_TAG). */
export const TOURS_TAG = "tours";

const SUMMARY_SELECT = `
  id, slug, title, area, area_slug, difficulty, duration_minutes, price_from_cents,
  summary, meeting_point, pickup_points,
  tour_departures ( id, starts_at, ends_at, capacity, seats_taken, price_cents, deposit_cents, status, pickup_points ),
  tour_images ( storage_path, alt, sort_order, media ( bucket, path, source_url, width ) )
`;

type DepartureRow = {
  id: string;
  starts_at: string;
  ends_at: string | null;
  capacity: number;
  seats_taken: number;
  price_cents: number;
  deposit_cents?: number | null;
  status: Departure["status"];
  pickup_points?: unknown;
};
type ImageRow = {
  storage_path: string;
  alt: string | null;
  sort_order: number;
  media: { bucket: string; path: string; source_url: string | null; width?: number | null } | null;
};

function toDepartures(rows: DepartureRow[], now: number): Departure[] {
  return rows
    .filter((d) => Date.parse(d.starts_at) > now && d.status !== "cancelled")
    .map((d) => ({
      id: d.id,
      startsAt: d.starts_at,
      endsAt: d.ends_at,
      seatsLeft: Math.max(d.capacity - d.seats_taken, 0),
      priceCents: d.price_cents,
      depositCents: d.deposit_cents,
      status: d.status,
      ...(pickupList(d.pickup_points).length ? { pickupPoints: pickupList(d.pickup_points) } : {}),
    }))
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
}

/**
 * Tour photos: the curated, credited library set for the tour's destination
 * when there is one (each photo is used once on the whole site), else the
 * photos uploaded in the admin.
 */
function toImages(
  rows: ImageRow[],
  title: string,
  areaSlug?: string | null,
  slug?: string,
  alts: string[] = [],
  locale: Locale = defaultLocale,
): TourImage[] {
  const curated = destinationPhotos(areaSlug, slug, locale);
  if (curated) return curated.map(({ url, alt, credit }) => ({ url, alt, credit }));
  return [...rows]
    .sort((a, b) => a.sort_order - b.sort_order)
    .flatMap((img, i) => {
      const url = mediaUrl(img.media);
      if (!url) return [];
      // Translated alt text (tour overlay field image_alt, one per photo in
      // order) wins; else the Spanish alt stored on the photo.
      return [{ url, alt: alts[i] ?? img.alt ?? `${title}, foto ${i + 1}` }];
    });
}

function toSummary(
  row: {
    slug: string;
    title: string;
    area: string | null;
    area_slug: string | null;
    difficulty: string | null;
    duration_minutes: number | null;
    price_from_cents: number | null;
    summary?: string | null;
    meeting_point?: string | null;
    pickup_points?: unknown;
    tour_departures: DepartureRow[];
    tour_images: ImageRow[];
  },
  now: number,
  tr: Record<string, unknown> = {},
  locale: Locale = defaultLocale,
): TourSummary {
  const title = str(tr.title, row.title);
  const images = toImages(
    row.tour_images,
    title,
    row.area_slug,
    row.slug,
    strList(tr.image_alt, []),
    locale,
  );
  return {
    slug: row.slug,
    title,
    area: str(tr.area, row.area),
    areaSlug: row.area_slug,
    difficulty: str(tr.difficulty, row.difficulty),
    durationMinutes: row.duration_minutes,
    priceFromCents: row.price_from_cents,
    summary: str(tr.summary, row.summary ?? null),
    meetingPoint: str(tr.meeting_point, row.meeting_point ?? null),
    pickupPoints: pickupList(row.pickup_points),
    image: images[0] ?? null,
    gallery: images,
    departures: toDepartures(row.tour_departures, now),
  };
}

function strings(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
}

/** All published tours with upcoming departures. Cached; refreshed hourly or on publish. */
export async function getPublishedTours(locale: Locale = defaultLocale): Promise<TourSummary[]> {
  "use cache";
  cacheTag(TOURS_TAG);
  cacheLife("hours");

  const { data, error } = await createPublicClient()
    .from("tours")
    .select(SUMMARY_SELECT)
    .eq("status", "published")
    .order("title");
  if (error) throw new Error(`Failed to load tours: ${error.message}`);
  const now = Date.now();
  const rows = (data ?? []) as unknown as (Parameters<typeof toSummary>[0] & { id: string })[];
  const overlay = await loadOverlay(
    "tour",
    rows.map((r) => r.id),
    locale,
  );
  return rows.map((row) => toSummary(row, now, overlay.get(row.id), locale));
}

export async function getTourSlugs(): Promise<string[]> {
  "use cache";
  cacheTag(TOURS_TAG);
  cacheLife("hours");

  const { data, error } = await createPublicClient()
    .from("tours")
    .select("slug")
    .eq("status", "published");
  if (error) throw new Error(`Failed to load tour slugs: ${error.message}`);
  return (data ?? []).map((r) => r.slug);
}

export async function getTourBySlug(
  slug: string,
  locale: Locale = defaultLocale,
): Promise<TourDetail | null> {
  "use cache";
  cacheTag(TOURS_TAG, `tour:${slug}`);
  cacheLife("hours");

  const { data, error } = await createPublicClient()
    .from("tours")
    .select(
      `${SUMMARY_SELECT},
       description, highlights, inclusions, exclusions, packing_list, pickup_points, map_url,
       seo_title, seo_description, price_note,
       tour_itinerary ( id, sort_order, time_label, title, body ),
       tour_faqs ( id, sort_order, question, answer )`,
    )
    .eq("status", "published")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw new Error(`Failed to load tour ${slug}: ${error.message}`);
  if (!data) return null;

  const [tourTr, itineraryTr, faqTr] = await Promise.all([
    loadOverlay("tour", [data.id], locale),
    loadOverlay(
      "tour_itinerary",
      data.tour_itinerary.map((r) => r.id),
      locale,
    ),
    loadOverlay(
      "tour_faq",
      data.tour_faqs.map((r) => r.id),
      locale,
    ),
  ]);
  const tr = tourTr.get(data.id) ?? {};
  const summary = toSummary(
    data as unknown as Parameters<typeof toSummary>[0],
    Date.now(),
    tr,
    locale,
  );
  return {
    ...summary,
    id: data.id,
    summary: str(tr.summary, data.summary),
    description: tr.description
      ? sanitizeDoc(tr.description)
      : data.description
        ? sanitizeDoc(data.description)
        : null,
    highlights: strList(tr.highlights, strings(data.highlights)),
    inclusions: strList(tr.inclusions, strings(data.inclusions)),
    exclusions: strList(tr.exclusions, strings(data.exclusions)),
    packingList: strList(tr.packing_list, strings(data.packing_list)),
    pickupPoints: pickupList(data.pickup_points),
    meetingPoint: str(tr.meeting_point, data.meeting_point),
    mapUrl: data.map_url,
    seoTitle: str(tr.seo_title, data.seo_title),
    seoDescription: str(tr.seo_description, data.seo_description),
    priceNote: str(tr.price_note, data.price_note),
    images: toImages(
      data.tour_images as ImageRow[],
      summary.title,
      data.area_slug,
      data.slug,
      strList(tr.image_alt, []),
      locale,
    ),
    itinerary: [...data.tour_itinerary]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((s) => {
        const t = itineraryTr.get(s.id) ?? {};
        return {
          title: str(t.title, s.title),
          timeLabel: str(t.time_label, s.time_label),
          body: str(t.body, s.body),
        };
      }),
    faqs: [...data.tour_faqs]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((f) => {
        const t = faqTr.get(f.id) ?? {};
        return { question: str(t.question, f.question), answer: str(t.answer, f.answer) };
      }),
  };
}

/** Same area first, then soonest departure (FR-27). */
export function relatedTours(all: TourSummary[], current: TourSummary, limit = 3): TourSummary[] {
  const next = (t: TourSummary) =>
    t.departures[0] ? Date.parse(t.departures[0].startsAt) : Number.POSITIVE_INFINITY;
  // Only trips you can book now: a tour without upcoming open dates stays off this list.
  return all
    .filter((t) => t.slug !== current.slug)
    .filter((t) => t.departures.some((d) => d.status === "open" && d.seatsLeft > 0))
    .sort(
      (a, b) =>
        Number(b.areaSlug === current.areaSlug) - Number(a.areaSlug === current.areaSlug) ||
        next(a) - next(b),
    )
    .slice(0, limit);
}

/**
 * Cover photo (first gallery image, same rule as the tour page) per tour slug,
 * for the e-ticket header. Cached with the tours; missing slugs are left out.
 */
export async function getTourCovers(slugs: string[]): Promise<Record<string, string>> {
  "use cache";
  cacheTag(TOURS_TAG);
  cacheLife("hours");
  if (!slugs.length) return {};
  const { data, error } = await createPublicClient()
    .from("tours")
    .select(
      "slug, title, area_slug, tour_images ( storage_path, alt, sort_order, media ( bucket, path, source_url, width ) )",
    )
    .in("slug", slugs);
  if (error) return {};
  const out: Record<string, string> = {};
  for (const row of data ?? []) {
    const img = toImages(row.tour_images as ImageRow[], row.title, row.area_slug, row.slug)[0];
    if (img) out[row.slug] = img.url;
  }
  return out;
}
