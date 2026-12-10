/**
 * Import tours from a JSON file with the service role (same format as
 * Admin > Importar). For the owner's first fill of the catalogue.
 *
 *   pnpm import:tours migration/tripcelona-viajes-2026-12-10.json
 */
import { readFile } from "node:fs/promises";
import { importTours, tourFileSchema } from "@/lib/admin/tour-transfer";
import { createAdminClient } from "@/lib/supabase/admin";

async function main() {
  const path = process.argv[2];
  if (!path) throw new Error("Usage: pnpm import:tours <file.json>");
  const parsed = tourFileSchema.safeParse(JSON.parse(await readFile(path, "utf8")));
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    throw new Error(`Invalid file: ${issue.path.join(".") || "format"} — ${issue.message}`);
  }
  const result = await importTours(createAdminClient(), parsed.data);
  console.log(JSON.stringify(result, null, 2));
  if (result.errors.length) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
