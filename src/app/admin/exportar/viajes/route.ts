import { exportTours } from "@/lib/admin/tour-transfer";
import { ownerOnly, stamp } from "@/lib/admin/csv";
import { createClient } from "@/lib/supabase/server";

/** Owner: all tours as one JSON file (the file Admin > Importar reads). */
export async function GET() {
  const denied = await ownerOnly();
  if (denied) return denied;

  const data = await exportTours(await createClient());
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="excursiones-${stamp()}.json"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
