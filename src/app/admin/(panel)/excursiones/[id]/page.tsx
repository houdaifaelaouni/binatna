import { ArrowLeft, ArrowRight, Clock, ExternalLink, Gauge, MapPin, Pencil } from "lucide-react";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Flash } from "@/components/admin/flash";
import { Illustration } from "@/components/illustrations/illustration";
import { PageTitle, Panel, TourStatus } from "@/components/admin/ui";
import { Button } from "@/components/admin/button";
import { Input, Select, Textarea } from "@/components/admin/fields";
import { isoToMadrid } from "@/lib/admin/time";
import {
  addTourImage,
  moveTourImage,
  removeTourImage,
  setTourCover,
  updateTour,
} from "@/lib/admin/tour-actions";
import { allows } from "@/lib/auth/access";
import { requireStaff } from "@/lib/auth/staff";
import { DeparturesEditor } from "@/components/admin/departures-editor";
import { createClient } from "@/lib/supabase/server";
import { formatDateShort, formatDuration, formatPrice } from "@/lib/tours/format";
import { mediaUrl } from "@/lib/tours/media";
import { mediaOptions } from "@/lib/admin/media-options";
import { MediaDropzone } from "@/components/admin/media-dropzone";
import { TourPhotoGrid } from "@/components/admin/tour-photo-grid";
import { RichTextEditor } from "@/components/admin/rich-text-editor";
import {
  deleteItineraryStop,
  deleteTourFaq,
  saveItineraryStop,
  saveTourFaq,
} from "@/lib/admin/tour-extras-actions";

export const metadata: Metadata = { title: "Editar excursión" };

function asLines(value: unknown): string {
  return Array.isArray(value) ? value.filter((v) => typeof v === "string").join("\n") : "";
}
const euros = (cents: number | null) =>
  cents == null ? "" : String(cents / 100).replace(".", ",");

export default async function TourEdit({
  params,
  searchParams,
}: PageProps<"/admin/excursiones/[id]">) {
  const staff = await requireStaff("excursiones");
  const { id } = await params;
  const { ok, error } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const db = await createClient();
  const { data: tour } = await db.from("tours").select("*").eq("id", id).maybeSingle();
  if (!tour) notFound();
  const { data: departures } = await db
    .from("tour_departures")
    .select("id, starts_at, ends_at, capacity, seats_taken, price_cents, deposit_cents, status")
    .eq("tour_id", id)
    .order("starts_at", { ascending: false })
    .limit(30);
  const { data: images } = await db
    .from("tour_images")
    .select("id, alt, sort_order, media_id, media ( bucket, path, source_url, width )")
    .eq("tour_id", id)
    .order("sort_order")
    .limit(40);
  const [{ data: stops }, { data: tourFaqs }] = await Promise.all([
    db
      .from("tour_itinerary")
      .select("id, sort_order, time_label, title, body")
      .eq("tour_id", id)
      .order("sort_order")
      .order("created_at"),
    db
      .from("tour_faqs")
      .select("id, sort_order, question, answer")
      .eq("tour_id", id)
      .order("sort_order")
      .order("created_at"),
  ]);
  const nextStopOrder = ((stops ?? []).at(-1)?.sort_order ?? 0) + 10;
  const nextFaqOrder = ((tourFaqs ?? []).at(-1)?.sort_order ?? 0) + 10;
  const coverUrl = images?.[0] ? mediaUrl(images[0].media) : null;
  const onTour = new Set((images ?? []).map((i) => i.media_id));
  const allMedia = await mediaOptions(60);
  const library = allMedia.filter((m) => !onTour.has(m.id));

  const canManageDepartures = allows(staff, "salidas");
  const canSeePassengers = allows(staff, "reservas");
  const now = new Date().toISOString();
  const upcoming = (departures ?? []).filter((d) => d.starts_at > now).reverse();
  const next = upcoming.find((d) => d.status !== "cancelled");

  return (
    <div className="pb-24 lg:pb-0">
      <PageTitle
        back={{ href: "/admin/excursiones", label: "Excursiones" }}
        description={
          <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1">
            <TourStatus status={tour.status} />
            <span>/excursiones/{tour.slug}</span>
          </span>
        }
      >
        {tour.title}
      </PageTitle>
      <Flash ok={ok} error={error} />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-8">
        {/* Summary card: like a listing's reservation card, sticky on large screens. */}
        <aside className="lg:sticky lg:top-24 lg:order-2">
          <div className="overflow-hidden rounded-xl border border-secondary bg-primary shadow-lg">
            <div className="relative aspect-[16/10] bg-secondary">
              {coverUrl ? (
                <Image
                  src={coverUrl}
                  alt={images?.[0]?.alt ?? `${tour.title}, foto principal`}
                  fill
                  sizes="(min-width: 1128px) 340px, 100vw"
                  className="object-cover"
                />
              ) : (
                <Illustration
                  name="hikers"
                  className="absolute inset-0 m-auto aspect-[4/3] h-3/4"
                />
              )}
            </div>
            <div className="flex flex-col gap-5 p-5">
              <p className="text-sm text-tertiary">
                Desde{" "}
                <span className="text-lg font-semibold text-primary">
                  {tour.price_from_cents == null ? "—" : formatPrice(tour.price_from_cents)}
                </span>{" "}
                por persona
              </p>
              <ul className="flex flex-col gap-2.5 text-sm">
                <Fact icon={MapPin}>{tour.area || "Sin zona"}</Fact>
                <Fact icon={Clock}>
                  {tour.duration_minutes ? formatDuration(tour.duration_minutes) : "Sin duración"}
                </Fact>
                <Fact icon={Gauge}>{tour.difficulty || "Sin dificultad"}</Fact>
              </ul>
              <a
                href="#salidas"
                className="rounded-lg border border-secondary p-3 text-sm transition-colors hover:border-primary"
              >
                <span className="block text-xs font-semibold tracking-wide text-tertiary uppercase">
                  Próxima salida
                </span>
                {next ? (
                  <>
                    <span className="mt-0.5 block font-semibold first-letter:uppercase">
                      {formatDateShort(next.starts_at)} · {isoToMadrid(next.starts_at).time}
                    </span>
                    <span className="text-tertiary">
                      {Math.max(next.capacity - next.seats_taken, 0)} de {next.capacity} plazas
                      libres
                    </span>
                  </>
                ) : (
                  <span className="mt-0.5 block font-semibold text-error-primary">Sin fechas</span>
                )}
              </a>
              <Select label="Estado" name="status" form="tour-form" defaultValue={tour.status}>
                <option value="draft">Borrador (oculta)</option>
                <option value="published">Publicada</option>
                <option value="archived">Archivada (oculta)</option>
              </Select>
              <Button type="submit" form="tour-form" size="lg" className="hidden w-full lg:flex">
                Guardar excursión
              </Button>
              {tour.status === "published" && (
                <Link
                  className="inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-brand-secondary hover:underline"
                  href={`/excursiones/${tour.slug}`}
                  target="_blank"
                >
                  Ver en la web <ExternalLink aria-hidden size={14} />
                </Link>
              )}
            </div>
          </div>
        </aside>

        <div className="min-w-0 lg:order-1">
          <form id="tour-form" action={updateTour.bind(null, tour.id)}>
            <Section
              title="Información básica"
              description="Lo que se ve en la tarjeta del catálogo y en la cabecera de la ficha."
            >
              <div className="grid gap-4 md:grid-cols-2">
                <Input
                  label="Título"
                  name="title"
                  defaultValue={tour.title}
                  required
                  className="md:col-span-2"
                />
                <Input
                  label="Subtítulo"
                  name="subtitle"
                  defaultValue={tour.subtitle ?? ""}
                  className="md:col-span-2"
                />
                <Input label="Zona" name="area" defaultValue={tour.area ?? ""} />
                <Input label="Dificultad" name="difficulty" defaultValue={tour.difficulty ?? ""} />
                <Input
                  label="Duración (minutos)"
                  name="duration_minutes"
                  inputMode="numeric"
                  defaultValue={tour.duration_minutes ?? ""}
                />
                <Input
                  label="Precio por persona (€)"
                  name="price_from"
                  inputMode="decimal"
                  defaultValue={euros(tour.price_from_cents)}
                  required
                />
                <Input
                  label="Aviso junto al precio (opcional)"
                  name="price_note"
                  defaultValue={tour.price_note ?? ""}
                  placeholder="Ej.: Tren Cremallera no incluido (aprox. 30 €, se paga allí)"
                  className="md:col-span-2"
                />
              </div>
            </Section>

            <Section title="Punto de encuentro" description="Dónde y cómo llegar a la salida.">
              <div className="grid gap-4 md:grid-cols-2">
                <Input
                  label="Punto de encuentro"
                  name="meeting_point"
                  defaultValue={tour.meeting_point ?? ""}
                  className="md:col-span-2"
                />
                <Textarea
                  label="Puntos de subida (uno por línea, opcional)"
                  name="pickup_points"
                  rows={3}
                  defaultValue={asLines(tour.pickup_points)}
                  placeholder={
                    "Barcelona · 08:00 · Parada al lado de Plaça de Catalunya\nMataró · 08:30 · Estación de Renfe"
                  }
                  hint="Con dos o más, el cliente elige al reservar y su billete muestra su punto y su hora."
                  className="md:col-span-2"
                />
                <Input
                  label="Enlace al mapa (https)"
                  name="map_url"
                  defaultValue={tour.map_url ?? ""}
                />
                {tour.published_at ? (
                  <Input
                    label="URL (no editable)"
                    name="_slug"
                    defaultValue={`/excursiones/${tour.slug}`}
                    disabled
                  />
                ) : (
                  <Input
                    label="URL de la excursión"
                    name="slug"
                    defaultValue={tour.slug.startsWith("borrador-") ? "" : tour.slug}
                    placeholder="p. ej. ruta-por-montserrat"
                    pattern="[a-z0-9]+(-[a-z0-9]+)*"
                    hint="Minúsculas y guiones. Se fija al publicar por primera vez."
                  />
                )}
              </div>
            </Section>

            <Section title="Descripción" description="Un párrafo corto y los puntos fuertes.">
              <div className="grid gap-4">
                <Textarea
                  label="Resumen"
                  name="summary"
                  rows={3}
                  defaultValue={tour.summary ?? ""}
                />
                <Textarea
                  label="Destacados (uno por línea)"
                  name="highlights"
                  rows={5}
                  defaultValue={asLines(tour.highlights)}
                />
                <div>
                  <p className="mb-1.5 text-sm font-medium text-secondary">Descripción completa</p>
                  <RichTextEditor
                    name="description"
                    initial={tour.description}
                    images={allMedia}
                    label="Descripción completa"
                  />
                  <p className="mt-1.5 text-sm text-tertiary">
                    El texto largo de la ficha. Déjalo vacío para mostrar solo el resumen.
                  </p>
                </div>
              </div>
            </Section>

            <Section title="Qué incluye" description="Una línea por elemento.">
              <div className="grid gap-4 md:grid-cols-2">
                <Textarea
                  label="Incluye (uno por línea)"
                  name="inclusions"
                  rows={5}
                  defaultValue={asLines(tour.inclusions)}
                />
                <Textarea
                  label="No incluye (uno por línea)"
                  name="exclusions"
                  rows={5}
                  defaultValue={asLines(tour.exclusions)}
                />
                <Textarea
                  label="Qué llevar (uno por línea)"
                  name="packing_list"
                  rows={5}
                  defaultValue={asLines(tour.packing_list)}
                  className="md:col-span-2"
                />
              </div>
            </Section>

            <Section
              title="Buscadores"
              description="Título y descripción que muestran Google y las redes al compartir."
            >
              <div className="grid gap-4">
                <Input
                  label="Título SEO"
                  name="seo_title"
                  defaultValue={tour.seo_title ?? ""}
                  maxLength={70}
                  hint="Hasta 70 caracteres."
                />
                <Textarea
                  label="Descripción SEO"
                  name="seo_description"
                  rows={2}
                  maxLength={160}
                  defaultValue={tour.seo_description ?? ""}
                  hint="Hasta 160 caracteres."
                />
              </div>
            </Section>
          </form>

          <Panel
            title="Fotos"
            id="fotos"
            description="La primera foto es la principal: sale en la tarjeta y arriba de la ficha. Arrastra las fotos para cambiar el orden en que salen en la web (en el móvil, mantén pulsada la foto). Las flechas también sirven."
          >
            {images && images.length > 0 ? (
              <TourPhotoGrid
                key={images.map((img) => img.id).join()}
                tourId={tour.id}
                photos={images.map((img) => ({
                  id: img.id,
                  url: mediaUrl(img.media),
                  alt: img.alt ?? null,
                }))}
              />
            ) : (
              <p className="text-sm text-tertiary">Esta excursión aún no tiene fotos.</p>
            )}

            <form
              action={addTourImage.bind(null, tour.id)}
              className="mt-6 grid gap-4 border-t border-secondary pt-6 sm:grid-cols-2 sm:items-start"
            >
              <MediaDropzone />
              <Input
                label="Texto alternativo"
                name="alt"
                required
                hint="Describe lo que se ve, para quien no puede verla."
              />
              <Button type="submit" className="sm:col-span-2 sm:justify-self-start">
                Subir foto
              </Button>
            </form>

            {library.length > 0 && (
              <details className="mt-6 border-t border-secondary pt-6">
                <summary className="cursor-pointer text-sm font-semibold text-brand-secondary">
                  Elegir una foto de Medios
                </summary>
                <form action={addTourImage.bind(null, tour.id)} className="mt-4">
                  <fieldset>
                    <legend className="sr-only">Fotos de Medios</legend>
                    <div className="grid max-h-96 grid-cols-3 gap-3 overflow-y-auto p-1 sm:grid-cols-4">
                      {library.map((m) => (
                        <label
                          key={m.id}
                          className="relative aspect-square cursor-pointer overflow-hidden rounded-lg bg-secondary ring-brand-solid has-[:checked]:ring-4 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-focus-ring"
                        >
                          <input
                            type="radio"
                            name="media_id"
                            value={m.id}
                            required
                            className="sr-only"
                          />
                          <Image
                            src={m.url}
                            alt={m.alt || m.label}
                            fill
                            sizes="140px"
                            className="object-cover"
                          />
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <Button type="submit" className="mt-4">
                    Añadir foto elegida
                  </Button>
                </form>
              </details>
            )}
          </Panel>

          <Panel
            title="Ruta del día"
            id="ruta"
            className="scroll-mt-24"
            description="Las paradas del itinerario, en orden. Salen en la ficha y en el mapa de ruta."
          >
            {(stops ?? []).length === 0 && (
              <p className="mb-4 text-sm text-tertiary">Aún no hay paradas.</p>
            )}
            <ol className="grid gap-3">
              {(stops ?? []).map((s) => (
                <li key={s.id} className="rounded-xl border border-secondary">
                  <details>
                    <summary className="flex cursor-pointer items-center gap-3 px-4 py-3 text-sm">
                      <span className="w-14 shrink-0 font-semibold text-brand-secondary">
                        {s.time_label ?? "—"}
                      </span>
                      <span className="min-w-0 flex-1 truncate font-semibold">{s.title}</span>
                      <Pencil aria-hidden size={16} className="text-tertiary" />
                    </summary>
                    <form
                      action={saveItineraryStop.bind(null, tour.id, s.id)}
                      className="grid gap-3 border-t border-secondary p-4 sm:grid-cols-[120px_1fr_90px]"
                    >
                      <Input label="Hora" name="time_label" defaultValue={s.time_label ?? ""} />
                      <Input label="Parada" name="title" required defaultValue={s.title} />
                      <Input
                        label="Orden"
                        name="sort_order"
                        type="number"
                        min={0}
                        defaultValue={String(s.sort_order)}
                      />
                      <Textarea
                        label="Texto"
                        name="body"
                        rows={3}
                        defaultValue={s.body ?? ""}
                        className="sm:col-span-3"
                      />
                      <div className="flex flex-wrap gap-2 sm:col-span-3">
                        <Button type="submit" size="sm">
                          Guardar parada
                        </Button>
                        <Button
                          type="submit"
                          size="sm"
                          variant="tertiary"
                          formNoValidate
                          formAction={deleteItineraryStop.bind(null, tour.id, s.id)}
                        >
                          Borrar
                        </Button>
                      </div>
                    </form>
                  </details>
                </li>
              ))}
            </ol>
            <form
              action={saveItineraryStop.bind(null, tour.id, null)}
              className="mt-4 grid gap-3 rounded-xl border border-dashed border-primary p-4 sm:grid-cols-[120px_1fr_90px]"
            >
              <p className="text-base font-semibold sm:col-span-3">Nueva parada</p>
              <Input label="Hora" name="time_label" placeholder="08:00" />
              <Input label="Parada" name="title" required />
              <Input
                label="Orden"
                name="sort_order"
                type="number"
                min={0}
                defaultValue={String(nextStopOrder)}
              />
              <Textarea label="Texto" name="body" rows={2} className="sm:col-span-3" />
              <Button
                type="submit"
                variant="secondary"
                className="sm:col-span-3 sm:justify-self-start"
              >
                Añadir parada
              </Button>
            </form>
          </Panel>

          <Panel
            title="Preguntas de esta excursión"
            id="preguntas"
            className="scroll-mt-24"
            description="Las preguntas frecuentes que salen al final de la ficha."
          >
            {(tourFaqs ?? []).length === 0 && (
              <p className="mb-4 text-sm text-tertiary">Aún no hay preguntas.</p>
            )}
            <ul className="grid gap-3">
              {(tourFaqs ?? []).map((f) => (
                <li key={f.id} className="rounded-xl border border-secondary">
                  <details>
                    <summary className="flex cursor-pointer items-center gap-3 px-4 py-3 text-sm">
                      <span className="min-w-0 flex-1 truncate font-semibold">{f.question}</span>
                      <Pencil aria-hidden size={16} className="text-tertiary" />
                    </summary>
                    <form
                      action={saveTourFaq.bind(null, tour.id, f.id)}
                      className="grid gap-3 border-t border-secondary p-4 sm:grid-cols-[1fr_90px]"
                    >
                      <Input label="Pregunta" name="question" required defaultValue={f.question} />
                      <Input
                        label="Orden"
                        name="sort_order"
                        type="number"
                        min={0}
                        defaultValue={String(f.sort_order)}
                      />
                      <Textarea
                        label="Respuesta"
                        name="answer"
                        rows={3}
                        required
                        defaultValue={f.answer}
                        className="sm:col-span-2"
                      />
                      <div className="flex flex-wrap gap-2 sm:col-span-2">
                        <Button type="submit" size="sm">
                          Guardar pregunta
                        </Button>
                        <Button
                          type="submit"
                          size="sm"
                          variant="tertiary"
                          formNoValidate
                          formAction={deleteTourFaq.bind(null, tour.id, f.id)}
                        >
                          Borrar
                        </Button>
                      </div>
                    </form>
                  </details>
                </li>
              ))}
            </ul>
            <form
              action={saveTourFaq.bind(null, tour.id, null)}
              className="mt-4 grid gap-3 rounded-xl border border-dashed border-primary p-4 sm:grid-cols-[1fr_90px]"
            >
              <p className="text-base font-semibold sm:col-span-2">Nueva pregunta</p>
              <Input label="Pregunta" name="question" required />
              <Input
                label="Orden"
                name="sort_order"
                type="number"
                min={0}
                defaultValue={String(nextFaqOrder)}
              />
              <Textarea
                label="Respuesta"
                name="answer"
                rows={2}
                required
                className="sm:col-span-2"
              />
              <Button
                type="submit"
                variant="secondary"
                className="sm:col-span-2 sm:justify-self-start"
              >
                Añadir pregunta
              </Button>
            </form>
          </Panel>

          <Panel
            title="Salidas"
            id="salidas"
            className="scroll-mt-24"
            description={
              canManageDepartures
                ? "Fechas, plazas y precio de cada salida."
                : "Tu acceso no incluye cambiar fechas, plazas y precios."
            }
          >
            <DeparturesEditor
              tour={{ id: tour.id, price_from_cents: tour.price_from_cents }}
              departures={departures ?? []}
              canManage={canManageDepartures}
              canSeePassengers={canSeePassengers}
            />
          </Panel>
        </div>
      </div>

      {/* Phones and tablets: the save button stays in reach, as a bottom bar. */}
      <div className="fixed inset-x-0 bottom-0 z-20 flex items-center justify-between gap-3 border-t border-secondary bg-primary px-4 py-3 lg:hidden">
        <p className="min-w-0 truncate text-sm">
          <span className="font-semibold">
            {tour.price_from_cents == null ? "—" : formatPrice(tour.price_from_cents)}
          </span>{" "}
          <span className="text-tertiary">desde</span>
        </p>
        <Button type="submit" form="tour-form">
          Guardar excursión
        </Button>
      </div>
    </div>
  );
}

/** A form section: heading and one line of help above the fields, on a white card. */
function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="mb-6 rounded-xl border border-secondary bg-primary p-5 md:p-6">
      <h2 className="text-lg font-semibold">{title}</h2>
      {description && <p className="mt-1 mb-5 text-sm text-tertiary">{description}</p>}
      {children}
    </section>
  );
}

function Fact({ icon: Icon, children }: { icon: typeof MapPin; children: ReactNode }) {
  return (
    <li className="flex items-center gap-3">
      <Icon aria-hidden size={18} className="shrink-0 text-brand-secondary" />
      <span className="first-letter:uppercase">{children}</span>
    </li>
  );
}
