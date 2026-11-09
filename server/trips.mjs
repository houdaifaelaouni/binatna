// Server-side source of truth for prices and capacities.
// Keep in sync with src/data/trips.ts (the test suite checks the prices match).
export const TRIPS = {
  andorra: { title: "VIAJE A ANDORRA 🇦🇩 Y GRANDVALIRA CON BINATNA", priceCents: 3500, capacity: 55, booked: 22 },
};

export const MAX_PLACES = 10;

export function getTrip(id) {
  return Object.hasOwn(TRIPS, id) ? TRIPS[id] : null;
}

export function quoteCents(tripId, places) {
  const trip = getTrip(tripId);
  if (!trip) return null;
  return trip.priceCents * places;
}
