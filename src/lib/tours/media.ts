import { supabaseUrl } from "@/lib/supabase/env";

type MediaRow = {
  bucket: string;
  path: string;
  source_url: string | null;
  /** Set once the file is in Storage (pipeline / media:sync), like the wp-content route. */
  width?: number | null;
} | null;

/**
 * Public URL for a media row.
 *
 * TEMPORARY (until the Sprint 7 media pipeline, US-30): images have not been
 * copied into Supabase Storage yet, so we serve the legacy WordPress URL
 * recorded in `media.source_url`. Once a file is in Storage, `source_url`
 * stays for traceability but the Storage URL wins via MEDIA_FROM_STORAGE.
 */
export function mediaUrl(media: MediaRow): string | null {
  if (!media) return null;
  // Photos shipped with the site itself (public/photos/...) are always served locally.
  if (media.source_url?.startsWith("/")) return media.source_url;
  // A row with a width has its file in Binatna's own Storage (all 132 live rows,
  // checked 2026-12-11), so Storage wins even without MEDIA_FROM_STORAGE=true.
  const copied = (media.width ?? null) !== null || process.env.MEDIA_FROM_STORAGE === "true";
  if (!copied && media.source_url) return media.source_url;
  return `${supabaseUrl()}/storage/v1/object/public/${media.bucket}/${media.path}`;
}
