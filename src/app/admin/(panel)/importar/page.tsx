import { Download, Upload } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/admin/button";
import { Flash } from "@/components/admin/flash";
import { PageTitle, Panel } from "@/components/admin/ui";
import { requireStaff } from "@/lib/auth/staff";
import { importToursFile } from "@/lib/admin/tour-transfer-actions";

export const metadata: Metadata = { title: "Importar excursiones" };

/** Owner: move tours between sites with one JSON file (export is the reverse). */
export default async function ImportToursPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  await requireStaff("owner");
  const { ok, error } = await searchParams;

  return (
    <>
      <PageTitle
        back={{ href: "/admin/excursiones", label: "Excursiones" }}
        description="Copia excursiones de otro sitio con un archivo JSON, o guarda las tuyas."
      >
        Importar y exportar
      </PageTitle>
      <Flash ok={ok} error={error} />

      <Panel
        title="Importar excursiones"
        description="Sube un archivo JSON con la lista de excursiones. Una excursión con la misma URL se actualiza; las nuevas se crean. Las salidas que ya existen no se tocan."
      >
        <form action={importToursFile} className="grid max-w-xl gap-4">
          <label className="grid gap-1.5 text-sm font-medium text-fg-secondary">
            Archivo JSON
            <input
              type="file"
              name="file"
              accept=".json,application/json"
              required
              className="rounded-lg border border-border-secondary bg-bg-primary px-3 py-2 text-sm file:me-3 file:rounded-md file:border-0 file:bg-bg-secondary file:px-3 file:py-1.5 file:text-sm file:font-semibold"
            />
          </label>
          <p className="text-sm text-fg-tertiary">
            Las fotos se descargan de sus enlaces y se guardan en Medios. Puede tardar un poco si
            hay muchas.
          </p>
          <Button type="submit" className="justify-self-start">
            <Upload aria-hidden size={16} />
            Importar archivo
          </Button>
        </form>
      </Panel>

      <Panel
        title="Exportar excursiones"
        description="Descarga todas las excursiones con sus fechas, ruta del día, preguntas y fotos en un solo archivo JSON. Sirve como copia de seguridad o para pasarlas a otro sitio."
      >
        <Link
          prefetch={false}
          href="/admin/exportar/viajes"
          className="inline-flex items-center gap-2 rounded-lg bg-bg-secondary px-4 py-2 text-sm font-semibold text-fg-primary hover:bg-tertiary"
        >
          <Download aria-hidden size={16} />
          Descargar JSON
        </Link>
      </Panel>
    </>
  );
}
