/** Reviews copied from the Google Business Profile (source "Google"): the only ones shown. */
export function isGoogleReview(r: { source: string }): boolean {
  return /google/i.test(r.source);
}

/** Drops reviews whose text repeats an earlier one (same words, ignoring case and spacing). */
export function uniqueReviews<T extends { text: string }>(reviews: T[]): T[] {
  const seen = new Set<string>();
  return reviews.filter((r) => {
    const key = r.text
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/**
 * Every trip page shows all the Google reviews (owner, 2026-12-26), the ones about this trip
 * first. A review about another trip never goes in front of it.
 */
export function tripReviewsFirst<T extends { tourId: string | null; displayOrder?: number | null }>(
  reviews: T[],
  tourId: string,
): T[] {
  const own = reviews
    .filter((r) => r.tourId === tourId)
    .map((r, i) => ({ ...r, displayOrder: -1000 + i }));
  return [...own, ...reviews.filter((r) => r.tourId !== tourId)];
}

/** Average rating (one decimal, like Google shows it) and number of reviews. */
export function ratingSummary(reviews: { rating: number | null }[]): {
  rating: number;
  count: number;
} {
  const rated = reviews.filter((r) => r.rating != null);
  const avg = rated.length ? rated.reduce((s, r) => s + r.rating!, 0) / rated.length : 0;
  return { rating: Math.round(avg * 10) / 10, count: reviews.length };
}

/**
 * Reviews for the cards above the slider. When the owner numbered reviews in
 * the admin (displayOrder 1, 2, 3...), those come first in that order. Free
 * places are filled as before: the ones marked "featured" (one per trip when
 * possible), then the longest. The rest go in the slider, numbered ones first.
 */
export function pickFeatured<
  T extends {
    id: string;
    featured: boolean;
    text: string;
    tourId: string | null;
    displayOrder?: number | null;
  },
>(reviews: T[], n = 3): { featured: T[]; rest: T[] } {
  const ordered = reviews
    .filter((r) => r.displayOrder != null)
    .sort((a, b) => a.displayOrder! - b.displayOrder!);
  const picked: T[] = ordered.slice(0, n);
  const byLength = [...reviews].sort((a, b) => b.text.length - a.text.length);
  const marked = byLength.filter((r) => r.featured);
  const trips = new Set<string | null>(picked.map((r) => r.tourId));
  for (const r of marked) {
    if (picked.length < n && !picked.includes(r) && !trips.has(r.tourId)) {
      picked.push(r);
      trips.add(r.tourId);
    }
  }
  for (const r of [...marked, ...byLength]) {
    if (picked.length >= n) break;
    if (!picked.includes(r)) picked.push(r);
  }
  const ids = new Set(picked.map((r) => r.id));
  const others = reviews.filter((r) => !ids.has(r.id) && r.displayOrder == null);
  return { featured: picked, rest: [...ordered.filter((r) => !ids.has(r.id)), ...others] };
}
