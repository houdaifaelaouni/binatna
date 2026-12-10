"use server";

import { revalidatePath, updateTag } from "next/cache";
import { audit } from "@/lib/auth/audit";
import { assertStaff } from "@/lib/auth/staff";
import { createClient } from "@/lib/supabase/server";
import { TOURS_TAG } from "@/lib/tours/queries";
import { backWith } from "./redirect";
import { importTours, tourFileSchema } from "./tour-transfer";

const MAX_BYTES = 5 * 1024 * 1024;

/** Owner: upload a JSON file exported from Binatna (or another site) and copy its tours. */
export async function importToursFile(form: FormData) {
  const staff = await assertStaff("owner");
  const back = "/admin/importar";
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0)
    backWith(back, { error: "Elige un archivo JSON." });
  if (file.size > MAX_BYTES) backWith(back, { error: "El archivo pasa de 5 MB." });

  let json: unknown;
  try {
    json = JSON.parse(await file.text());
  } catch {
    backWith(back, { error: "El archivo no es JSON válido." });
  }

  const parsed = tourFileSchema.safeParse(json);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    backWith(back, {
      error: `Archivo no válido: ${issue.path.join(".") || "formato"} — ${issue.message}`,
    });
  }

  const result = await importTours(await createClient(), parsed.data);
  await audit(staff.id, "tour.import", "tours", null, {
    tours: result.tours,
    created: result.created,
    updated: result.updated,
  });
  updateTag(TOURS_TAG);
  revalidatePath("/admin/excursiones");

  const summary = `${result.created} nuevas, ${result.updated} actualizadas, ${result.departures} salidas, ${result.images} fotos`;
  if (result.errors.length)
    backWith(back, {
      error: `${summary}. ${result.errors.length} aviso(s): ${result.errors[0]}`,
    });
  backWith(back, { ok: summary });
}
