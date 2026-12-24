"use server";

import { site } from "@/lib/site";
import { randomBytes } from "node:crypto";
import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { audit } from "@/lib/auth/audit";
import { assertStaff } from "@/lib/auth/staff";
import { cancelDeparture } from "@/lib/payments/service";
import { createClient } from "@/lib/supabase/server";
import { docText, sanitizeDoc, type RichDoc } from "@/lib/content/rich-text";
import { TOURS_TAG } from "@/lib/tours/queries";
import { storeImage } from "./media-store";
import { backWith } from "./redirect";
import { eurosToCents, madridToIso } from "./time";

const lines = z
  .string()
  .optional()
  .transform((v) =>
    (v ?? "")
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean),
  );
const optionalText = z
  .string()
  .optional()
  .transform((v) => (v?.trim() ? v.trim() : null));

const tourSchema = z.object({
  title: z.string().trim().min(3, "El título es obligatorio."),
  subtitle: optionalText,
  area: optionalText,
  summary: optionalText,
  difficulty: optionalText,
  duration_minutes: z
    .string()
    .optional()
    .transform((v) => (v?.trim() ? Number(v) : null))
    .refine(
      (v) => v === null || (Number.isInteger(v) && v > 0),
      "Duración en minutos, número entero.",
    ),
  price_from: z.string().transform((v, ctx) => {
    const cents = eurosToCents(v);
    if (cents === null) ctx.addIssue({ code: "custom", message: "Precio «desde» no válido." });
    return cents ?? 0;
  }),
  meeting_point: optionalText,
  price_note: optionalText,
  map_url: optionalText.refine(
    (v) => v === null || /^https:\/\//.test(v),
    "El mapa debe ser un enlace https.",
  ),
  highlights: lines,
  inclusions: lines,
  exclusions: lines,
  packing_list: lines,
  pickup_points: lines,
  seo_title: optionalText,
  seo_description: optionalText,
  // Tiptap JSON from the rich-text editor; absent when the form has no editor.
  description: z.string().max(2_000_000, "Descripción demasiado larga.").optional(),
  status: z.enum(["draft", "published", "archived"]),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "La URL solo admite minúsculas, números y guiones.")
    .optional(),
});

/** False for an editor left empty (Tiptap still sends one blank paragraph). */
function hasContent(doc: RichDoc): boolean {
  return doc.content.some(
    (b) => b.type !== "paragraph" || docText({ type: "doc", content: [b] }).trim() !== "",
  );
}

function firstError(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Revisa el formulario.";
}

/** Staff create a draft tour and land in its editor. */
export async function createTour() {
  const staff = await assertStaff("excursiones");
  const db = await createClient();
  const { data, error } = await db
    .from("tours")
    .insert({
      title: "Nueva excursión",
      slug: `borrador-${randomBytes(3).toString("hex")}`,
      status: "draft",
      // Every trip leaves from Barcelona and Mataró (owner 2026-12-23).
      meeting_point: site.meetingPoint,
      map_url: site.meetingPointMapHref,
      pickup_points: [...site.defaultPickupPoints],
    })
    .select("id")
    .single();
  if (error) backWith("/admin/excursiones", { error: `No se pudo crear: ${error.message}` });
  await db.from("tour_itinerary").insert([
    { tour_id: data.id, sort_order: 1, time_label: "08:00", title: "Salida desde Barcelona" },
    { tour_id: data.id, sort_order: 2, time_label: "08:30", title: "Salida desde Mataró" },
    // The way back always drops Mataró first (owner 2026-12-23, no fixed time).
    { tour_id: data.id, sort_order: 98, time_label: null, title: "Llegada a Mataró" },
    { tour_id: data.id, sort_order: 99, time_label: null, title: "Llegada aproximada a Barcelona" },
  ]);
  await audit(staff.id, "tour.create", "tours", data.id);
  redirect(`/admin/excursiones/${data.id}`);
}

/** Staff (owner or editor) edit tour content (US-25). */
export async function updateTour(tourId: string, form: FormData) {
  const staff = await assertStaff("excursiones");
  const back = `/admin/excursiones/${tourId}`;
  const parsed = tourSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) backWith(back, { error: firstError(parsed.error) });
  const { price_from, slug, description: rawDescription, ...fields } = parsed.data;
  const doc = rawDescription === undefined ? undefined : sanitizeDoc(rawDescription);
  // An empty editor clears the description (the page then shows the summary only).
  const description = doc === undefined ? undefined : hasContent(doc) ? doc : null;

  const db = await createClient();
  const { data: current } = await db
    .from("tours")
    .select("status, published_at, slug")
    .eq("id", tourId)
    .single();
  // The URL can change only until the tour is first published (links stay stable).
  const nextSlug = !current?.published_at && slug ? slug : current?.slug;
  if (fields.status === "published" && nextSlug?.startsWith("borrador-"))
    backWith(back, { error: "Elige la URL de la excursión antes de publicarla." });
  const { error } = await db
    .from("tours")
    .update({
      ...fields,
      ...(description !== undefined ? { description: description as never } : {}),
      slug: nextSlug,
      price_from_cents: price_from,
      published_at:
        fields.status === "published" && !current?.published_at
          ? new Date().toISOString()
          : current?.published_at,
    })
    .eq("id", tourId);
  if (error)
    backWith(back, {
      error:
        error.code === "23505"
          ? "Ya hay otra excursión con esa URL."
          : `No se pudo guardar: ${error.message}`,
    });

  await audit(staff.id, "tour.update", "tours", tourId, {
    status: fields.status,
    title: fields.title,
    price_from_cents: price_from,
  });
  updateTag(TOURS_TAG);
  backWith(back, { ok: "guardado" });
}

const departureSchema = z
  .object({
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha no válida."),
    start: z.string().regex(/^\d{2}:\d{2}$/, "Hora de salida no válida."),
    end: z.string().regex(/^(\d{2}:\d{2})?$/, "Hora de regreso no válida."),
    capacity: z.coerce.number().int("Plazas: número entero.").min(1, "Mínimo 1 plaza.").max(500),
    price: z.string(),
    deposit: z.string().optional(),
    status: z.enum(["open", "sold_out"]).optional(),
  })
  .transform((v, ctx) => {
    const priceCents = eurosToCents(v.price);
    if (priceCents === null || priceCents === 0) {
      ctx.addIssue({ code: "custom", message: "Precio no válido." });
      return z.NEVER;
    }
    const depositCents = v.deposit?.trim() ? eurosToCents(v.deposit) : null;
    if (v.deposit?.trim() && (depositCents === null || depositCents === 0)) {
      ctx.addIssue({ code: "custom", message: "Señal no válida." });
      return z.NEVER;
    }
    if (depositCents !== null && depositCents >= priceCents) {
      ctx.addIssue({ code: "custom", message: "La señal debe ser menor que el precio." });
      return z.NEVER;
    }
    const startsAt = madridToIso(v.date, v.start);
    const endsAt = v.end ? madridToIso(v.date, v.end) : null;
    if (endsAt && endsAt <= startsAt) {
      ctx.addIssue({ code: "custom", message: "El regreso debe ser posterior a la salida." });
      return z.NEVER;
    }
    return { startsAt, endsAt, capacity: v.capacity, priceCents, depositCents, status: v.status };
  });

/** Forms on the Salidas page send back="salidas"; the trip page sends nothing. */
function departureBack(tourId: string, form: FormData) {
  return form.get("back") === "salidas"
    ? `/admin/salidas#viaje-${tourId}`
    : `/admin/excursiones/${tourId}#salidas`;
}

/** "salidas" area: departures carry capacity and prices (RLS enforces it too). */
export async function createDeparture(tourId: string, form: FormData) {
  const staff = await assertStaff("salidas");
  const back = departureBack(tourId, form);
  const parsed = departureSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) backWith(back, { error: firstError(parsed.error) });
  const d = parsed.data;
  if (new Date(d.startsAt) <= new Date()) backWith(back, { error: "La fecha ya ha pasado." });

  const db = await createClient();
  const { data, error } = await db
    .from("tour_departures")
    .insert({
      tour_id: tourId,
      starts_at: d.startsAt,
      ends_at: d.endsAt,
      capacity: d.capacity,
      price_cents: d.priceCents,
      deposit_cents: d.depositCents,
    })
    .select("id")
    .single();
  if (error)
    backWith(back, {
      error:
        error.code === "23505"
          ? "Ya hay una salida a esa hora."
          : `No se pudo crear: ${error.message}`,
    });

  await audit(staff.id, "departure.create", "tour_departures", data!.id, { tourId, ...d });
  updateTag(TOURS_TAG);
  backWith(back, { ok: "salida_creada" });
}

export async function updateDeparture(tourId: string, departureId: string, form: FormData) {
  const staff = await assertStaff("salidas");
  const back = departureBack(tourId, form);
  const parsed = departureSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) backWith(back, { error: firstError(parsed.error) });
  const d = parsed.data;

  const db = await createClient();
  const { data: current } = await db
    .from("tour_departures")
    .select("seats_taken, status")
    .eq("id", departureId)
    .single();
  if (!current) backWith(back, { error: "Salida no encontrada." });
  if (current.status === "cancelled") backWith(back, { error: "La salida está cancelada." });
  if (d.capacity < current.seats_taken)
    backWith(back, {
      error: `No puedes bajar a ${d.capacity} plazas: ya hay ${current.seats_taken} ocupadas o retenidas.`,
    });

  // Full means sold out; extra capacity reopens sales unless the owner closed them.
  const status = d.capacity <= current.seats_taken ? "sold_out" : (d.status ?? "open");
  const { error } = await db
    .from("tour_departures")
    .update({
      starts_at: d.startsAt,
      ends_at: d.endsAt,
      capacity: d.capacity,
      price_cents: d.priceCents,
      deposit_cents: d.depositCents,
      status,
    })
    .eq("id", departureId);
  if (error) backWith(back, { error: `No se pudo guardar: ${error.message}` });

  await audit(staff.id, "departure.update", "tour_departures", departureId, { ...d, status });
  updateTag(TOURS_TAG);
  backWith(back, { ok: "guardado" });
}

/** Cancel a departure: refunds every paid booking and emails customers (US-22). */
export async function cancelDepartureAction(tourId: string, departureId: string, form: FormData) {
  const staff = await assertStaff("salidas");
  const back = departureBack(tourId, form);
  if (form.get("confirm") !== "on")
    backWith(back, { error: "Marca la casilla de confirmación para cancelar la salida." });

  const report = await cancelDeparture(departureId);
  await audit(staff.id, "departure.cancel", "tour_departures", departureId, report);
  updateTag(TOURS_TAG);
  if (report.failed.length)
    backWith(back, {
      error: `Salida cancelada, pero ${report.failed.length} reembolso(s) fallaron: ${report.failed
        .map((f) => `${f.reference} (${f.error})`)
        .join(", ")}. Vuelve a cancelar para reintentarlo o revísalo en Redsys.`,
    });
  backWith(back, { ok: "salida_cancelada" });
}

const uuid = z.string().uuid();

async function nextImageOrder(db: Awaited<ReturnType<typeof createClient>>, tourId: string) {
  const { data } = await db
    .from("tour_images")
    .select("sort_order")
    .eq("tour_id", tourId)
    .order("sort_order", { ascending: false })
    .limit(1);
  return (data?.[0]?.sort_order ?? -1) + 1;
}

/** Adds a photo to a tour: a new upload, or an image already in Medios. */
export async function addTourImage(tourId: string, form: FormData) {
  const staff = await assertStaff("excursiones");
  const back = `/admin/excursiones/${tourId}#fotos`;
  const db = await createClient();

  let mediaId: string;
  let path: string;
  let altText: string | null;
  const file = form.get("file");
  if (file instanceof File && file.size > 0) {
    const stored = await storeImage(db, file, form.get("alt"));
    if ("error" in stored) backWith(back, { error: stored.error });
    await audit(staff.id, "media.upload", "media", stored.id, { path: stored.path });
    mediaId = stored.id;
    path = stored.path;
    altText = String(form.get("alt")).trim();
  } else {
    const picked = uuid.safeParse(form.get("media_id"));
    if (!picked.success) backWith(back, { error: "Sube una foto o elige una de Medios." });
    const { data: media } = await db
      .from("media")
      .select("id, path, alt")
      .eq("id", picked.data)
      .maybeSingle();
    if (!media) backWith(back, { error: "Esa imagen ya no está en Medios." });
    mediaId = media.id;
    path = media.path;
    altText = media.alt;
  }

  const { data, error } = await db
    .from("tour_images")
    .insert({
      tour_id: tourId,
      media_id: mediaId,
      storage_path: path,
      alt: altText,
      sort_order: await nextImageOrder(db, tourId),
    })
    .select("id")
    .single();
  if (error) backWith(back, { error: `No se pudo añadir: ${error.message}` });
  await audit(staff.id, "tour.image_add", "tour_images", data.id, { tourId, mediaId });
  updateTag(TOURS_TAG);
  backWith(back, { ok: "foto_anadida" });
}

/** Takes a photo off the tour. The image stays in Medios. */
export async function removeTourImage(tourId: string, imageId: string) {
  const staff = await assertStaff("excursiones");
  const back = `/admin/excursiones/${tourId}#fotos`;
  const db = await createClient();
  const { error } = await db.from("tour_images").delete().eq("id", imageId).eq("tour_id", tourId);
  if (error) backWith(back, { error: `No se pudo quitar: ${error.message}` });
  await audit(staff.id, "tour.image_remove", "tour_images", imageId, { tourId });
  updateTag(TOURS_TAG);
  backWith(back, { ok: "foto_quitada" });
}

/** Makes a photo the tour's main one (first in the gallery). */
export async function setTourCover(tourId: string, imageId: string) {
  const staff = await assertStaff("excursiones");
  const back = `/admin/excursiones/${tourId}#fotos`;
  const db = await createClient();
  const { data: first } = await db
    .from("tour_images")
    .select("sort_order")
    .eq("tour_id", tourId)
    .order("sort_order")
    .limit(1);
  const { error } = await db
    .from("tour_images")
    .update({ sort_order: (first?.[0]?.sort_order ?? 0) - 1 })
    .eq("id", imageId)
    .eq("tour_id", tourId);
  if (error) backWith(back, { error: `No se pudo cambiar: ${error.message}` });
  await audit(staff.id, "tour.image_cover", "tour_images", imageId, { tourId });
  updateTag(TOURS_TAG);
  backWith(back, { ok: "foto_portada" });
}

/**
 * Saves a new photo order after a drag and drop in the admin. `ids` is the
 * full list in its new order; the first one becomes the main photo. Returns
 * instead of redirecting so the grid can stay where it is.
 */
export async function reorderTourImages(
  tourId: string,
  ids: string[],
): Promise<{ ok: true } | { ok: false; error: string }> {
  const staff = await assertStaff("excursiones");
  const db = await createClient();
  const { data: rows, error: readError } = await db
    .from("tour_images")
    .select("id, sort_order")
    .eq("tour_id", tourId);
  if (readError || !rows) return { ok: false, error: "No se pudo leer el orden de las fotos." };
  const known = new Set(rows.map((r) => r.id));
  if (
    ids.length !== known.size ||
    new Set(ids).size !== ids.length ||
    ids.some((id) => !known.has(id))
  )
    return { ok: false, error: "Las fotos han cambiado. Recarga la página y prueba otra vez." };
  for (const [i, id] of ids.entries()) {
    if (rows.find((r) => r.id === id)?.sort_order === i) continue;
    const { error } = await db
      .from("tour_images")
      .update({ sort_order: i })
      .eq("id", id)
      .eq("tour_id", tourId);
    if (error) return { ok: false, error: `No se pudo cambiar el orden: ${error.message}` };
  }
  await audit(staff.id, "tour.image_reorder", "tour_images", ids[0] ?? null, { tourId, ids });
  updateTag(TOURS_TAG);
  revalidatePath(`/admin/excursiones/${tourId}`);
  return { ok: true };
}

/**
 * Moves a photo one place earlier (-1) or later (+1) in the tour gallery.
 * Renumbers every photo 0..n-1 so gaps or ties left by older edits disappear.
 */
export async function moveTourImage(tourId: string, imageId: string, dir: -1 | 1) {
  const staff = await assertStaff("excursiones");
  const back = `/admin/excursiones/${tourId}#fotos`;
  const db = await createClient();
  const { data: rows, error: readError } = await db
    .from("tour_images")
    .select("id, sort_order")
    .eq("tour_id", tourId)
    .order("sort_order")
    .order("id");
  if (readError || !rows) backWith(back, { error: "No se pudo leer el orden de las fotos." });
  const ids = rows.map((r) => r.id);
  const from = ids.indexOf(imageId);
  const to = from + dir;
  if (from < 0 || to < 0 || to >= ids.length) backWith(back, { ok: "foto_orden" });
  [ids[from], ids[to]] = [ids[to]!, ids[from]!];
  for (const [i, id] of ids.entries()) {
    if (rows.find((r) => r.id === id)?.sort_order === i) continue;
    const { error } = await db
      .from("tour_images")
      .update({ sort_order: i })
      .eq("id", id)
      .eq("tour_id", tourId);
    if (error) backWith(back, { error: `No se pudo cambiar el orden: ${error.message}` });
  }
  await audit(staff.id, "tour.image_move", "tour_images", imageId, { tourId, dir });
  updateTag(TOURS_TAG);
  backWith(back, { ok: "foto_orden" });
}
