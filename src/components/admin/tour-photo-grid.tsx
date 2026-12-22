"use client";

/**
 * Trip photos in the admin, reordered by drag and drop (mouse, touch and
 * keyboard: focus the handle, Space, arrows, Space). The first photo is the
 * main one. The arrow buttons stay as a fallback and still work without JS.
 * Each drop saves the whole order with reorderTourImages. The page keys this
 * component on the photo order, so a fresh server render resets it.
 */
import {
  DndContext,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ArrowLeft, ArrowRight, GripVertical } from "lucide-react";
import Image from "next/image";
import { useId, useState, useTransition } from "react";
import { Button } from "@/components/admin/button";
import {
  moveTourImage,
  removeTourImage,
  reorderTourImages,
  setTourCover,
} from "@/lib/admin/tour-actions";
import { cn } from "@/lib/cn";

export type TourPhoto = { id: string; url: string | null; alt: string | null };

export function TourPhotoGrid({ tourId, photos }: { tourId: string; photos: TourPhoto[] }) {
  const [items, setItems] = useState(photos);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const dndId = useId();

  const sensors = useSensors(
    // Mouse and touch apart: a pointer sensor loses touches to page scrolling.
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    // On phones a short press starts the drag, so the page still scrolls.
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function onDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    const from = items.findIndex((p) => p.id === active.id);
    const to = items.findIndex((p) => p.id === over.id);
    if (from < 0 || to < 0) return;
    const before = items;
    const next = arrayMove(items, from, to);
    setItems(next);
    setStatus(null);
    startTransition(async () => {
      let res: Awaited<ReturnType<typeof reorderTourImages>>;
      try {
        res = await reorderTourImages(
          tourId,
          next.map((p) => p.id),
        );
      } catch {
        res = {
          ok: false,
          error: "No se pudo guardar el orden. Recarga la página y prueba otra vez.",
        };
      }
      if (res.ok) setStatus({ ok: true, text: "Orden de las fotos guardado." });
      else {
        setItems(before);
        setStatus({ ok: false, text: res.error });
      }
    });
  }

  return (
    <>
      <DndContext
        id={dndId}
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={onDragEnd}
        accessibility={{
          screenReaderInstructions: {
            draggable:
              "Para mover una foto, pulsa espacio, usa las flechas y pulsa espacio otra vez para soltarla. Escape cancela.",
          },
        }}
      >
        <SortableContext items={items.map((p) => p.id)} strategy={rectSortingStrategy}>
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {items.map((p, i) => (
              <SortablePhoto
                key={p.id}
                tourId={tourId}
                photo={p}
                index={i}
                last={i === items.length - 1}
                busy={pending}
              />
            ))}
          </ul>
        </SortableContext>
      </DndContext>
      <p
        role="status"
        aria-live="polite"
        className={cn(
          "mt-3 min-h-5 text-sm",
          status?.ok === false ? "text-error-primary" : "text-fg-tertiary",
        )}
      >
        {pending ? "Guardando el orden…" : (status?.text ?? "")}
      </p>
    </>
  );
}

function SortablePhoto({
  tourId,
  photo,
  index,
  last,
  busy,
}: {
  tourId: string;
  photo: TourPhoto;
  index: number;
  last: boolean;
  busy: boolean;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: photo.id });
  const n = index + 1;

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn("relative flex flex-col gap-2", isDragging && "z-10")}
    >
      <div
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        aria-label={`${index === 0 ? "Principal · " : ""}Arrastrar foto ${n}`}
        title="Arrastra para cambiar el orden"
        className={cn(
          "group relative aspect-[4/3] cursor-grab touch-manipulation overflow-hidden rounded-lg bg-bg-secondary outline-brand select-none focus-visible:outline-2 focus-visible:outline-offset-2 active:cursor-grabbing",
          isDragging && "shadow-xl ring-2 ring-brand",
        )}
        style={{ WebkitTouchCallout: "none" }}
      >
        {photo.url && (
          <Image
            src={photo.url}
            alt={photo.alt ?? ""}
            fill
            sizes="220px"
            draggable={false}
            className="pointer-events-none object-cover"
          />
        )}
        <span className="absolute top-2 left-2 rounded-md bg-bg-primary px-2 py-0.5 text-xs font-semibold shadow-xs">
          {index === 0 ? "Principal" : `${n}`}
        </span>
        <span
          aria-hidden
          className="absolute top-2 right-2 rounded-md bg-bg-primary/90 p-1 text-fg-secondary shadow-xs"
        >
          <GripVertical className="size-4" />
        </span>
      </div>
      <div className="flex flex-wrap gap-2">
        <form action={moveTourImage.bind(null, tourId, photo.id, -1)}>
          <Button
            type="submit"
            size="sm"
            variant="secondary"
            disabled={index === 0 || busy}
            aria-label={`Mover foto ${n} antes`}
            title="Mover antes"
          >
            <ArrowLeft aria-hidden className="size-4" />
          </Button>
        </form>
        <form action={moveTourImage.bind(null, tourId, photo.id, 1)}>
          <Button
            type="submit"
            size="sm"
            variant="secondary"
            disabled={last || busy}
            aria-label={`Mover foto ${n} después`}
            title="Mover después"
          >
            <ArrowRight aria-hidden className="size-4" />
          </Button>
        </form>
        {index > 0 && (
          <form action={setTourCover.bind(null, tourId, photo.id)}>
            <Button type="submit" size="sm" variant="secondary" disabled={busy}>
              Hacer principal
            </Button>
          </form>
        )}
        <form action={removeTourImage.bind(null, tourId, photo.id)}>
          <Button
            type="submit"
            size="sm"
            variant="tertiary"
            disabled={busy}
            aria-label={`Quitar foto ${n}`}
          >
            Quitar
          </Button>
        </form>
      </div>
    </li>
  );
}
