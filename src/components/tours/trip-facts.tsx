import type { Locale } from "@/lib/i18n/config";
import { createT } from "@/lib/i18n/translate";
import { tripFacts } from "@/lib/tours/facts";
import type { TourDetail } from "@/lib/tours/types";

/** Small "De un vistazo" facts table shown right under the trip hero. */
export function TripFacts({ tour, locale }: { tour: TourDetail; locale: Locale }) {
  const t = createT(locale);
  const rows = tripFacts(tour, locale);
  return (
    <section aria-labelledby="facts-heading" className="pt-8 md:pt-10">
      <h2 id="facts-heading" className="mb-3 text-lg font-semibold text-primary">
        {t("De un vistazo")}
      </h2>
      <table className="w-full overflow-hidden rounded-2xl text-sm ring-1 ring-secondary ring-inset">
        <tbody className="divide-y divide-secondary">
          {rows.map((r) => (
            <tr key={r.label} className="align-top">
              <th
                scope="row"
                className="w-[34%] bg-secondary px-4 py-3 text-start font-semibold text-primary md:w-[22%]"
              >
                {r.label}
              </th>
              <td className="px-4 py-3 text-secondary">
                {r.stops ? (
                  <ul className="space-y-1">
                    {r.stops.map((s) => (
                      <li key={s.text}>
                        <a
                          href={s.mapUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline decoration-dotted underline-offset-2 hover:text-brand-secondary"
                        >
                          {s.text}
                        </a>
                      </li>
                    ))}
                  </ul>
                ) : (
                  r.value
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
