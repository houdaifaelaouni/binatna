"use server";

import { z } from "zod";
import { audit } from "@/lib/auth/audit";
import { TITLE_PRESETS, cleanAreas, isTeamTitle } from "@/lib/auth/access";
import { assertStaff } from "@/lib/auth/staff";
import { createAdminClient } from "@/lib/supabase/admin";
import { backWith } from "./redirect";
import { grantStaff } from "./staff-admin";

const TEAM = "/admin/equipo";
const uuid = z.string().uuid();

const inviteSchema = z.object({
  email: z.email({ error: "Email no válido." }).trim(),
  fullName: z.string().trim().max(120).optional(),
  // "propietario" or one of the team titles.
  title: z.string().trim(),
});

/** Add a team member (email + title) or another owner. Team members get the title's preset areas. */
export async function inviteStaff(form: FormData) {
  const owner = await assertStaff("owner");
  const parsed = inviteSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success)
    backWith(TEAM, { error: parsed.error.issues[0]?.message ?? "Revisa el formulario." });
  const { email, fullName, title } = parsed.data;
  const asOwner = title === "propietario";
  if (!asOwner && !isTeamTitle(title)) backWith(TEAM, { error: "Elige un puesto." });

  let userId = "";
  try {
    const result = await grantStaff(email, asOwner ? "owner" : "editor", {
      fullName: fullName || undefined,
    });
    userId = result.userId;
    const db = createAdminClient();
    const { error } = await db
      .from("profiles")
      .update(
        asOwner
          ? { admin_access: null, team_title: null }
          : {
              admin_access: [...TITLE_PRESETS[title as keyof typeof TITLE_PRESETS]],
              team_title: title,
            },
      )
      .eq("id", userId);
    if (error) throw new Error(error.message);
    await audit(owner.id, "staff.grant", "profiles", userId, {
      role: asOwner ? "owner" : "editor",
      title: asOwner ? null : title,
      invited: result.invited,
    });
  } catch (error) {
    backWith(TEAM, { error: `No se pudo añadir: ${(error as Error).message}` });
  }
  // Team members go straight to their edit screen to fine-tune the areas.
  backWith(asOwner ? TEAM : `${TEAM}/${userId}`, { ok: "invitado" });
}

/** Save a team member's title and areas (checkboxes). */
export async function saveTeamAccess(userId: string, form: FormData) {
  const owner = await assertStaff("owner");
  if (!uuid.safeParse(userId).success) backWith(TEAM, { error: "Persona no válida." });
  const back = `${TEAM}/${userId}`;
  if (userId === owner.id) backWith(back, { error: "No puedes cambiar tu propio acceso." });
  const title = String(form.get("title") ?? "");
  if (!isTeamTitle(title)) backWith(back, { error: "Elige un puesto." });
  const areas = cleanAreas(form.getAll("areas"));

  const db = createAdminClient();
  const { error } = await db
    .from("profiles")
    .update({ role: "editor", team_title: title, admin_access: areas })
    .eq("id", userId);
  if (error) backWith(back, { error: error.message });
  await audit(owner.id, "staff.access", "profiles", userId, { title, areas });
  backWith(back, { ok: "acceso" });
}

/** Owner / team member / no access. */
export async function setStaffRole(userId: string, form: FormData) {
  const owner = await assertStaff("owner");
  const role = String(form.get("role") ?? "");
  if (!uuid.safeParse(userId).success) backWith(TEAM, { error: "Persona no válida." });
  if (!["owner", "team", "none"].includes(role)) backWith(TEAM, { error: "Rol no válido." });
  if (userId === owner.id) backWith(TEAM, { error: "No puedes cambiar tu propio rol." });

  const db = createAdminClient();
  const update =
    role === "owner"
      ? { role: "owner" as const, admin_access: null, team_title: null }
      : role === "team"
        ? { role: "editor" as const, admin_access: [], team_title: "personalizado" }
        : { role: null, admin_access: null, team_title: null };
  const { error } = await db.from("profiles").update(update).eq("id", userId);
  if (error) backWith(TEAM, { error: error.message });
  if (role === "none") await db.auth.admin.signOut(userId).catch(() => undefined);
  await audit(owner.id, "staff.role", "profiles", userId, { role });
  backWith(role === "team" ? `${TEAM}/${userId}` : TEAM, {
    ok: role === "none" ? "acceso_quitado" : "rol",
  });
}
