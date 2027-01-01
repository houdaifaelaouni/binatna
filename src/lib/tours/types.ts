export type Departure = {
  id: string;
  startsAt: string; // ISO
  endsAt: string | null;
  seatsLeft: number;
  priceCents: number;
  /** Deposit per person paid online; the rest in cash on the day. Null = full price online. */
  depositCents?: number | null;
  status: "open" | "sold_out" | "cancelled";
  /** This date's own boarding points when they differ from the trip's (tour_departures.pickup_points). */
  pickupPoints?: string[];
};

export type TourImage = {
  url: string;
  alt: string;
  /** Author and licence, for photos from the curated library. */
  credit?: import("@/lib/photos/library").PhotoCredit;
};

export type TourSummary = {
  slug: string;
  title: string;
  area: string | null;
  areaSlug: string | null;
  difficulty: string | null;
  durationMinutes: number | null;
  priceFromCents: number | null;
  /** Short teaser shown under the title on cards. */
  summary?: string | null;
  meetingPoint?: string | null;
  /** Boarding points ("Mataró · 08:30 · …"); cards show their towns. */
  pickupPoints?: string[];
  image: TourImage | null;
  /** Every published photo of the tour, in order (home gallery). */
  gallery?: TourImage[];
  /** Upcoming departures (open or sold out), soonest first. */
  departures: Departure[];
};

export type TourDetail = TourSummary & {
  id: string;
  summary: string | null;
  description: import("@/lib/content/rich-text").RichDoc | null;
  highlights: string[];
  inclusions: string[];
  exclusions: string[];
  packingList: string[];
  /** Boarding points the customer picks from at checkout (empty = just meetingPoint). */
  pickupPoints: string[];
  meetingPoint: string | null;
  mapUrl: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  /** Cost paid on the day, shown next to the price (e.g. the Núria rack railway). */
  priceNote: string | null;
  images: TourImage[];
  itinerary: { title: string; timeLabel: string | null; body: string | null }[];
  faqs: { question: string; answer: string }[];
};
