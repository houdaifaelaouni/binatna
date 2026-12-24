import type { Metadata } from "next";
import { LockIcon } from "lucide-react";
import { ButtonLink } from "@/components/admin/button";
import { AREAS, areaLabel, isArea } from "@/lib/auth/access";
import { requireStaff } from "@/lib/auth/staff";

export const metadata: Metadata = { title: "Sin acceso" };

/** Shown instead of an error when someone opens a page outside their areas. */
export default async function NoPermissionPage({ searchParams }: PageProps<"/admin/sin-permiso">) {
  const staff = await requireStaff();
  const { zona } = await searchParams;
  const what =
    zona === "propietario"
      ? "Esta sección es solo para el propietario."
      : isArea(zona)
        ? `Tu acceso no incluye «${areaLabel(zona)}».`
        : "Tu acceso no incluye esta sección.";
  const mine = AREAS.filter((a) => staff.areas.includes(a.key));

  return (
    <div className="mx-auto flex max-w-lg flex-col items-center py-16 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-secondary text-tertiary">
        <LockIcon aria-hidden size={24} />
      </span>
      <h1 className="mt-5 text-2xl leading-8 font-semibold text-primary">No tienes acceso</h1>
      <p className="mt-2 text-md text-tertiary">
        {what} Si lo necesitas, pide al propietario que te lo active en Ajustes › Equipo.
      </p>
      {mine.length > 0 && (
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          {mine.slice(0, 6).map((a) => (
            <ButtonLink key={a.key} href={a.href} variant="secondary" size="sm">
              {a.label}
            </ButtonLink>
          ))}
        </div>
      )}
    </div>
  );
}
