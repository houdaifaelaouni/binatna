import { notFound, redirect } from "next/navigation";
import { isLocale, localizePath } from "@/lib/i18n/config";

// The Christmas campaign landing was taken off the site (owner, 2026-12-07).
// Old links and ads land on the Village de Noël trip page instead. A temporary
// redirect, so the page can come back without browsers remembering the move.
export default async function VillageLandingPage({
  params,
}: PageProps<"/[lang]/l/village-de-noel">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  redirect(localizePath("/excursiones/village-de-noel-le-barcares", lang));
}
