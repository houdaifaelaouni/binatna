import type { Metadata } from "next";
import Link from "next/link";
import { Flash } from "@/components/admin/flash";
import { SettingsTabs } from "@/components/admin/settings";
import { CountBadge, PageTitle, Panel } from "@/components/admin/ui";
import { Avatar } from "@/components/uui/base/avatar/avatar";
import { Button } from "@/components/admin/button";
import { Input, Select } from "@/components/admin/fields";
import { AREAS, LEGACY_EDITOR_AREAS, TEAM_TITLES, teamTitleLabel } from "@/lib/auth/access";
import { inviteStaff } from "@/lib/admin/team-actions";
import { requireStaff } from "@/lib/auth/staff";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Equipo" };

const lastLogin = (iso: string | null) =>
  iso
    ? new Intl.DateTimeFormat("es-ES", {
        dateStyle: "short",
        timeStyle: "short",
        timeZone: "Europe/Madrid",
      }).format(new Date(iso))
    : "Invitación pendiente";

export default async function TeamPage({ searchParams }: PageProps<"/admin/equipo">) {
  const me = await requireStaff("owner");
  const { ok, error } = await searchParams;
  const db = await createClient();
  const { data: members } = await db.rpc("team_members");
  const list = members ?? [];

  return (
    <>
      <PageTitle crumbs={[{ label: "Ajustes" }]}>Ajustes</PageTitle>
      <SettingsTabs current="/admin/equipo" role="owner" />
      <Flash ok={ok} error={error} />
      <Panel
        title="Equipo"
        description="Quién entra en el panel y qué secciones ve. Los propietarios lo ven todo."
        badge={<CountBadge>{list.length}</CountBadge>}
      >
        <ul className="-mx-5 -my-5 divide-y divide-secondary">
          {list.map((m) => {
            const isOwner = m.role === "owner";
            const legacy = !isOwner && m.admin_access == null;
            const areas = isOwner
              ? []
              : AREAS.filter((a) => (m.admin_access ?? LEGACY_EDITOR_AREAS).includes(a.key));
            return (
              <li key={m.id} className="flex flex-col gap-3 px-5 py-4 md:flex-row md:items-center">
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <Avatar size="md" initials={(m.full_name || m.email).slice(0, 1).toUpperCase()} />
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-primary">
                        {m.full_name || m.email.split("@")[0]}
                      </span>
                      <span
                        className={
                          isOwner
                            ? "rounded-full bg-brand-solid px-2 py-0.5 text-xs font-semibold text-white"
                            : "rounded-full bg-secondary px-2 py-0.5 text-xs font-semibold text-secondary"
                        }
                      >
                        {isOwner
                          ? m.id === me.id
                            ? "Propietario (tú)"
                            : "Propietario"
                          : (teamTitleLabel(m.team_title) ?? (legacy ? "Editor" : "Equipo"))}
                      </span>
                    </p>
                    <p className="truncate text-sm text-tertiary">{m.email}</p>
                    <p className="mt-1.5 text-sm text-tertiary">
                      {isOwner ? (
                        "Acceso a todo"
                      ) : areas.length === 0 ? (
                        <span className="text-error-primary">Sin secciones</span>
                      ) : (
                        <span className="flex flex-wrap gap-1.5">
                          {areas.map((a) => (
                            <span
                              key={a.key}
                              className="rounded-md border border-secondary px-1.5 py-0.5 text-xs text-secondary"
                            >
                              {a.label}
                            </span>
                          ))}
                        </span>
                      )}
                    </p>
                    <p className="mt-1.5 text-xs text-quaternary">
                      Último acceso: {lastLogin(m.last_sign_in_at)}
                    </p>
                  </div>
                </div>
                {m.id !== me.id && (
                  <Link
                    href={`/admin/equipo/${m.id}`}
                    className="inline-flex h-10 items-center justify-center self-start rounded-lg border border-primary px-3.5 text-sm font-semibold text-secondary hover:bg-primary_hover md:self-center"
                  >
                    {isOwner ? "Gestionar" : "Editar acceso"}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </Panel>
      <Panel
        title="Añadir a alguien"
        description="El puesto marca unas secciones por defecto. Después puedes cambiarlas una a una."
      >
        <form
          action={inviteStaff}
          className="grid gap-3 md:grid-cols-[1fr_1fr_200px_auto] md:items-end"
        >
          <Input label="Email" name="email" type="email" required autoComplete="off" />
          <Input label="Nombre" name="fullName" />
          <Select label="Puesto" name="title" defaultValue="marketing">
            {TEAM_TITLES.map((t) => (
              <option key={t.key} value={t.key}>
                {t.label}
              </option>
            ))}
            <option value="propietario">Propietario (todo)</option>
          </Select>
          <Button type="submit" className="h-11">
            Añadir
          </Button>
        </form>
        <p className="mt-3 text-sm text-tertiary">
          Pagos, Equipo, Ajustes y el panel de cifras son siempre solo para propietarios.
        </p>
      </Panel>
    </>
  );
}
