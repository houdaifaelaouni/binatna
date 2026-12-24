import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Flash } from "@/components/admin/flash";
import { PageTitle, Panel } from "@/components/admin/ui";
import { Button } from "@/components/admin/button";
import { TeamAccessForm } from "@/components/admin/team-access-form";
import { LEGACY_EDITOR_AREAS, cleanAreas } from "@/lib/auth/access";
import { saveTeamAccess, setStaffRole } from "@/lib/admin/team-actions";
import { requireStaff } from "@/lib/auth/staff";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Editar acceso" };

export default async function TeamMemberPage({
  params,
  searchParams,
}: PageProps<"/admin/equipo/[id]">) {
  const me = await requireStaff("owner");
  const { id } = await params;
  const { ok, error } = await searchParams;
  const db = await createClient();
  const { data: members } = await db.rpc("team_members");
  const m = (members ?? []).find((x) => x.id === id);
  if (!m || m.id === me.id) notFound();
  const isOwner = m.role === "owner";
  const name = m.full_name || m.email.split("@")[0];

  return (
    <>
      <PageTitle back={{ href: "/admin/equipo", label: "Equipo" }} description={m.email}>
        {name}
      </PageTitle>
      <Flash ok={ok} error={error} />

      {isOwner ? (
        <Panel title="Propietario" description="Ve y cambia todo, también pagos, equipo y ajustes.">
          <form action={setStaffRole.bind(null, m.id)}>
            <input type="hidden" name="role" value="team" />
            <Button type="submit" variant="secondary">
              Pasar a miembro del equipo
            </Button>
          </form>
        </Panel>
      ) : (
        <Panel
          title="Acceso"
          description="Solo verá en el menú las secciones marcadas. Si abre otra, verá «No tienes acceso»."
        >
          <TeamAccessForm
            action={saveTeamAccess.bind(null, m.id)}
            title={m.team_title}
            areas={cleanAreas(m.admin_access ?? LEGACY_EDITOR_AREAS)}
          />
        </Panel>
      )}

      <Panel title="Más opciones">
        <div className="flex flex-col gap-3 sm:flex-row">
          {!isOwner && (
            <form action={setStaffRole.bind(null, m.id)}>
              <input type="hidden" name="role" value="owner" />
              <Button type="submit" variant="secondary" className="w-full sm:w-auto">
                Hacer propietario
              </Button>
            </form>
          )}
          <form action={setStaffRole.bind(null, m.id)}>
            <input type="hidden" name="role" value="none" />
            <Button type="submit" variant="outline" className="w-full text-error-primary sm:w-auto">
              Quitar acceso
            </Button>
          </form>
        </div>
      </Panel>
    </>
  );
}
