import "server-only";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  AREA_KEYS,
  LEGACY_EDITOR_AREAS,
  allows,
  cleanAreas,
  type AccessNeed,
  type Area,
} from "./access";

export type StaffRole = "owner" | "editor";
export type Staff = {
  id: string;
  email: string;
  name: string | null;
  role: StaffRole;
  isOwner: boolean;
  /** Areas this person can open (owners: all of them). */
  areas: Area[];
  /** true = team member with an explicit area list (not an old editor). */
  restricted: boolean;
  title: string | null;
};

type StaffCheck =
  | { status: "ok"; staff: Staff }
  | { status: "signed_out" }
  | { status: "mfa_required" }
  | { status: "no_role" }
  | { status: "forbidden"; staff: Staff };

/**
 * Server-side role check (US-24). Reads the user from the verified session,
 * the role from `profiles`, and requires the MFA level the user enrolled.
 */
export async function checkStaff(required: AccessNeed = "any"): Promise<StaffCheck> {
  // Request-time only: keeps the auth client (which reads the clock) out of prerenders.
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { status: "signed_out" };

  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal && aal.nextLevel === "aal2" && aal.currentLevel !== "aal2") {
    return { status: "mfa_required" };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name, admin_access, team_title")
    .eq("id", user.id)
    .maybeSingle();
  if (!profile?.role) return { status: "no_role" };

  const isOwner = profile.role === "owner";
  const restricted = !isOwner && Array.isArray(profile.admin_access);
  const staff: Staff = {
    id: user.id,
    email: user.email ?? "",
    name: profile.full_name,
    role: profile.role,
    isOwner,
    areas: isOwner
      ? [...AREA_KEYS]
      : restricted
        ? cleanAreas(profile.admin_access ?? [])
        : [...LEGACY_EDITOR_AREAS],
    restricted,
    title: isOwner ? null : (profile.team_title ?? null),
  };
  if (!allows(staff, required)) return { status: "forbidden", staff };
  return { status: "ok", staff };
}

/** For pages: redirects instead of rendering anything sensitive. */
export async function requireStaff(required: AccessNeed = "any"): Promise<Staff> {
  const check = await checkStaff(required);
  switch (check.status) {
    case "ok":
      return check.staff;
    case "signed_out":
      redirect("/admin/login");
    case "mfa_required":
      redirect("/admin/verificar");
    case "no_role":
      redirect("/admin/sin-acceso");
    case "forbidden":
      redirect(`/admin/sin-permiso${noAccessQuery(required)}`);
  }
}

export class AdminAccessError extends Error {}

/** For server actions: throws, so a forged POST never reaches the data. */
export async function assertStaff(required: AccessNeed = "any"): Promise<Staff> {
  const check = await checkStaff(required);
  if (check.status !== "ok") throw new AdminAccessError(`Admin access denied: ${check.status}`);
  return check.staff;
}

function noAccessQuery(need: AccessNeed): string {
  if (need === "owner") return "?zona=propietario";
  if (typeof need === "string" && need !== "any") return `?zona=${need}`;
  if (Array.isArray(need) && need[0]) return `?zona=${need[0]}`;
  return "";
}
