// Server-side source of truth for prices and capacities.
// Keep in sync with src/data/trips.ts (the test suite checks the prices match).
//
// priceCents   full price of one place, shown on the trip page.
// depositCents what one place costs online now; the rest (price − deposit) is paid on the day of the trip.
//              When missing, the full price is paid online.
// Online payments add the bank fee (FEE_RATE) on top. The customer pays it, and only sees it at checkout.
export const FEE_RATE = 0.03;

export const TRIPS = {
  "village-de-noel": {
    title: "VILLAGE DE NOËL DE LE BARCARÈS 🎄 CON BINATNA",
    priceCents: 4000,
    depositCents: 3000,
    capacity: 50,
    booked: 0,
    date: "2026-12-12",
    departTime: "10:00",
    meetingPoint: "Plaza España, Barcelona",
  },
  // Past trip: no longer on sale, kept so its bookings and passes still show the right name.
  andorra: {
    title: "VIAJE A ANDORRA 🇦🇩 Y GRANDVALIRA CON BINATNA",
    priceCents: 3500,
    capacity: 55,
    booked: 22,
    date: "2026-11-28",
    departTime: "07:00",
    meetingPoint: "Estació del Nord, Carrer d'Alí Bei 80",
    archived: true,
  },
};

export const MAX_PLACES = 10;

export function getTrip(id) {
  return Object.hasOwn(TRIPS, id) ? TRIPS[id] : null;
}

/** What is charged online for `places`: the online part, the bank fee and their total. */
export function breakdown(tripId, places) {
  const trip = getTrip(tripId);
  if (!trip) return null;
  const nowPerPlace = trip.depositCents ?? trip.priceCents;
  const baseCents = nowPerPlace * places;
  const feeCents = trip.depositCents ? Math.round(baseCents * FEE_RATE) : 0;
  return {
    priceCents: trip.priceCents,
    nowPerPlaceCents: nowPerPlace,
    baseCents,
    feeCents,
    totalCents: baseCents + feeCents,
    laterCents: (trip.priceCents - nowPerPlace) * places, // paid on the day of the trip
  };
}

/** The amount Stripe must collect online for `places`. */
export function quoteCents(tripId, places) {
  return breakdown(tripId, places)?.totalCents ?? null;
}
