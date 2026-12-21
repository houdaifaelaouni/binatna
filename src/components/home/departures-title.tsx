diff --git a/src/app/(site)/[lang]/page.tsx b/src/app/(site)/[lang]/page.tsx
index 22f3a2d..8103195 100644
--- a/src/app/(site)/[lang]/page.tsx
+++ b/src/app/(site)/[lang]/page.tsx
@@ -27,6 +27,7 @@ import { getSiteContent } from "@/lib/site-content";
 import { library, slotPhoto } from "@/lib/photos/library";
 import { TourCard } from "@/components/tours/tour-card";
 import { getPublishedTours } from "@/lib/tours/queries";
+import { pickupCitiesStartWith } from "@/lib/booking/pickup";
 
 /**
  * Home hero background: Binatna's own clip (IMG_7394, Costa Brava),
@@ -82,6 +83,10 @@ export default async function Home({ params }: PageProps<"/[lang]">) {
   // programme + price only (owner, 2026-12-13).
   const upcoming = bySoonest.filter((x) => x.departures.length > 0);
   const pastTrips = bySoonest.filter((x) => x.departures.length === 0);
+  // The shared diagram must not promise a pickup that one of these trips skips.
+  const showMataro =
+    upcoming.length > 0 &&
+    upcoming.every((tour) => pickupCitiesStartWith(tour.pickupPoints, ["Barcelona", "Mataró"]));
 
   return (
     <>
@@ -106,6 +111,7 @@ export default async function Home({ params }: PageProps<"/[lang]">) {
           title={t("Próximas salidas")}
           eyebrow={t("Salidas en grupo")}
           from="Barcelona"
+          via={showMataro ? "Mataró" : undefined}
           to={[
             ...new Set(upcoming.map((x) => x.area).filter((a): a is string => !!a)),
             t("Tus destinos"),
diff --git a/src/components/home/departures-title.tsx b/src/components/home/departures-title.tsx
index 963ac66..b6b73f1 100644
--- a/src/components/home/departures-title.tsx
+++ b/src/components/home/departures-title.tsx
@@ -6,7 +6,7 @@ import { Fragment, useEffect, useRef, useState } from "react";
 /*
  * Header of the home "Próximas salidas" section (owner design v3, 2026-12-06):
  * gold-lined eyebrow, Montserrat 700 title with the acute accent in gold, and
- * a curved Barcelona -> Tus destinos route with a bus.
+ * a curved Barcelona → (optional pickup) → destination route with a bus.
  *
  * The animation is 100 % scroll-linked (no timers): progress p goes 0 -> 1
  * while the header travels up the viewport, and back when scrolling up.
@@ -23,8 +23,9 @@ const GOLD = "#10B981";
 const TRAIL = "#5B1FE8";
 
 // Route curve in a 600 x 130 box: low on the left (Barcelona), up to the right.
-const ROUTE = "M24 100 C 130 104, 170 30, 290 58 S 470 112, 576 34";
+const ROUTE = "M24 100 C 130 104, 170 30, 300 58 S 470 112, 576 34";
 const START = { x: 24, y: 100 };
+const VIA = { x: 300, y: 58 };
 const END = { x: 576, y: 34 };
 
 const clamp = (n: number) => Math.min(1, Math.max(0, n));
@@ -34,12 +35,15 @@ export function DeparturesTitle({
   title,
   eyebrow,
   from,
+  via,
   to,
 }: {
   id: string;
   title: string;
   eyebrow: string;
   from: string;
+  /** Intermediate pickup common to the trips represented by the diagram. */
+  via?: string;
   /** One label, or the destinations to cycle through (read from the trips). */
   to: string | string[];
 }) {
@@ -175,6 +179,12 @@ export function DeparturesTitle({
           {/* Barcelona */}
           <circle cx={START.x} cy={START.y} r="9" fill="#fff" stroke={NAVY} strokeWidth="3" />
           <circle cx={START.x} cy={START.y} r="3.5" fill={NAVY} />
+          {via && (
+            <>
+              <circle cx={VIA.x} cy={VIA.y} r="9" fill="#fff" stroke={NAVY} strokeWidth="3" />
+              <circle cx={VIA.x} cy={VIA.y} r="3.5" fill={NAVY} />
+            </>
+          )}
           {/* Tus destinos: lights up on arrival */}
           <circle cx={END.x} cy={END.y} r="18" fill={GOLD} className="tc-next-glow" />
           <circle
@@ -201,9 +211,17 @@ export function DeparturesTitle({
             </g>
           </g>
         </svg>
-        <div className="mt-1 flex justify-between text-[0.7rem] font-semibold tracking-[0.14em] uppercase md:text-xs">
-          <span>{from}</span>
-          <span key={shown} className="tc-dest">
+        <div
+          dir="ltr"
+          className={`mt-1 gap-2 text-[0.7rem] font-semibold tracking-[0.14em] uppercase md:text-xs ${
+            via ? "grid grid-cols-3" : "flex justify-between"
+          }`}
+        >
+          <span dir="auto" className="text-left">
+            {from}
+          </span>
+          {via && <span dir="auto">{via}</span>}
+          <span key={shown} dir="auto" className="tc-dest text-right">
             {names[shown % names.length]}
           </span>
         </div>
diff --git a/src/lib/booking/pickup.ts b/src/lib/booking/pickup.ts
index 5b60c79..f8bd1b1 100644
--- a/src/lib/booking/pickup.ts
+++ b/src/lib/booking/pickup.ts
@@ -17,6 +17,18 @@ export function pickupLabel(point: string): string {
     .trim();
 }
 
+export function pickupCitiesStartWith(
+  points: readonly string[] | undefined,
+  cities: readonly string[],
+): boolean {
+  const normalize = (city: string) =>
+    city.normalize("NFD").replace(/\p{M}/gu, "").trim().toLowerCase();
+  return cities.every((city, index) => {
+    const point = points?.[index];
+    return point !== undefined && normalize(pickupLabel(point).split("·")[0]) === normalize(city);
+  });
+}
+
 const TIME = /\b([01]?\d|2[0-3])[:.h]([0-5]\d)\b/;
 
 /** Minutes after midnight of the line's time, or null when it has none. */
diff --git a/src/lib/tours/queries.ts b/src/lib/tours/queries.ts
index 742d8a3..2ac8d9a 100644
--- a/src/lib/tours/queries.ts
+++ b/src/lib/tours/queries.ts
@@ -14,7 +14,7 @@ export const TOURS_TAG = "tours";
 
 const SUMMARY_SELECT = `
   id, slug, title, area, area_slug, difficulty, duration_minutes, price_from_cents,
-  summary, meeting_point,
+  summary, meeting_point, pickup_points,
   tour_departures ( id, starts_at, ends_at, capacity, seats_taken, price_cents, deposit_cents, status ),
   tour_images ( storage_path, alt, sort_order, media ( bucket, path, source_url, width ) )
 `;
@@ -88,6 +88,7 @@ function toSummary(
     price_from_cents: number | null;
     summary?: string | null;
     meeting_point?: string | null;
+    pickup_points?: unknown;
     tour_departures: DepartureRow[];
     tour_images: ImageRow[];
   },
@@ -114,6 +115,7 @@ function toSummary(
     priceFromCents: row.price_from_cents,
     summary: str(tr.summary, row.summary ?? null),
     meetingPoint: str(tr.meeting_point, row.meeting_point ?? null),
+    pickupPoints: pickupList(row.pickup_points),
     image: images[0] ?? null,
     gallery: images,
     departures: toDepartures(row.tour_departures, now),
@@ -171,7 +173,7 @@ export async function getTourBySlug(
     .from("tours")
     .select(
       `${SUMMARY_SELECT},
-       description, highlights, inclusions, exclusions, packing_list, pickup_points, map_url,
+       description, highlights, inclusions, exclusions, packing_list, map_url,
        seo_title, seo_description, price_note,
        tour_itinerary ( id, sort_order, time_label, title, body ),
        tour_faqs ( id, sort_order, question, answer )`,
diff --git a/src/lib/tours/types.ts b/src/lib/tours/types.ts
index c868109..17c3f10 100644
--- a/src/lib/tours/types.ts
+++ b/src/lib/tours/types.ts
@@ -27,6 +27,8 @@ export type TourSummary = {
   /** Short teaser shown under the title on cards. */
   summary?: string | null;
   meetingPoint?: string | null;
+  /** Ordered boarding points configured for a published tour. */
+  pickupPoints?: string[];
   image: TourImage | null;
   /** Every published photo of the tour, in order (home gallery). */
   gallery?: TourImage[];
diff --git a/tests/unit/pickup.test.ts b/tests/unit/pickup.test.ts
index ddad7c2..c294159 100644
--- a/tests/unit/pickup.test.ts
+++ b/tests/unit/pickup.test.ts
@@ -1,8 +1,25 @@
 import { describe, expect, it } from "vitest";
-import { pickupLabel, pickupMapUrl, pickupMinutes, pickupStartsAt } from "@/lib/booking/pickup";
+import {
+  pickupCitiesStartWith,
+  pickupLabel,
+  pickupMapUrl,
+  pickupMinutes,
+  pickupStartsAt,
+} from "@/lib/booking/pickup";
 import { ownerAlertEmail, ticketEmail } from "@/lib/email/templates";
 
 describe("pickup points", () => {
+  it("matches configured pickup cities in order, not a mention in the address", () => {
+    const cities = ["Barcelona", "Mataró"];
+    const points = ["Barcelona · 08:00 · Plaça de Catalunya", "MATARO · 08:30 · Repsol"];
+    expect(pickupCitiesStartWith(points, cities)).toBe(true);
+    expect(pickupCitiesStartWith([...points].reverse(), cities)).toBe(false);
+    expect(pickupCitiesStartWith(points.slice(0, 1), cities)).toBe(false);
+    expect(pickupCitiesStartWith(undefined, cities)).toBe(false);
+    expect(pickupCitiesStartWith([points[0], "Cabrera · 08:30 · Road to Mataró"], cities)).toBe(
+      false,
+    );
+  });
   it("reads the time of a line", () => {
     expect(pickupMinutes("Mataró · 08:30 · Estación de Renfe")).toBe(510);
     expect(pickupMinutes("Barcelona")).toBeNull();
