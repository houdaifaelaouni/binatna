import type { Metadata } from "next";
import QRCode from "qrcode";
import { PageTitle } from "@/components/admin/ui";
import { requireStaff } from "@/lib/auth/staff";
import { siteUrl } from "@/lib/seo/site-url";
import { getSiteSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Cartel QR de reseñas" };

/** Printable A4 poster for the bus: a QR to /api/resena, which forwards to Google. */
export default async function ReviewPoster() {
  await requireStaff("owner");
  const { reviewUrl } = await getSiteSettings();
  const target = `${siteUrl()}/api/resena`;
  const svg = await QRCode.toString(target, { type: "svg", margin: 1, width: 360 });

  return (
    <>
      <div className="print:hidden">
        <PageTitle
          crumbs={[{ label: "Ajustes", href: "/admin/ajustes" }, { label: "Cartel QR de reseñas" }]}
        >
          Cartel QR de reseñas
        </PageTitle>
        {!reviewUrl && (
          <p className="mb-4 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
            Falta el enlace de reseñas en Ajustes. Hasta que lo pongas, el QR lleva a la portada.
          </p>
        )}
        <p className="mb-6 text-sm text-gray-600">
          Imprime con Ctrl+P / Cmd+P en A4. Pégalo en los asientos o enséñalo en la vuelta.
        </p>
      </div>
      <section
        // The printed poster stays in its five languages whatever the admin language.
        data-no-translate
        className="mx-auto flex max-w-[180mm] flex-col items-center gap-6 rounded-2xl border border-gray-200 bg-white p-10 text-center print:border-0"
      >
        <p className="text-3xl font-bold text-[#1F4D3A]">Binatna</p>
        <h1 className="text-4xl font-bold leading-tight">¿Te ha gustado la excursión?</h1>
        <p className="text-xl">Déjanos una reseña en Google. Solo 30 segundos.</p>
        <div
          className="size-[90mm] [&_svg]:size-full"
          // Generated locally from our own URL, no user input.
          dangerouslySetInnerHTML={{ __html: svg }}
        />
        <p className="text-lg text-gray-700">
          Did you enjoy the trip? Leave us a Google review.
          <br />
          Vous avez aimé ? Laissez-nous un avis Google.
          <br />
          T&apos;ha agradat? Deixa&apos;ns una ressenya a Google.
          <br />
          Ti è piaciuta? Lasciaci una recensione su Google.
        </p>
        <p className="text-sm text-gray-500">{target.replace(/^https:\/\//, "")}</p>
      </section>
    </>
  );
}
