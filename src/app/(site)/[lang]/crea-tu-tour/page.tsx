import { notFound, permanentRedirect } from "next/navigation";
import { isLocale, localizePath } from "@/lib/i18n/config";

// The group-trip quote wizard was taken off the site (owner, 2026-12-06).
// Old links and Google results land on the trip catalogue instead.
export default async function QuotePage({ params }: PageProps<"/[lang]/crea-tu-tour">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  permanentRedirect(localizePath("/ofertas-de-viajes", lang));
}
