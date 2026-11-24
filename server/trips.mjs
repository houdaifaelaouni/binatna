// Server-side source of truth for prices and capacities.
// Keep in sync with src/data/trips.ts (the test suite checks the prices match).
export const TRIPS = {
  andorra: {
    title: "VIAJE A ANDORRA 🇦🇩 Y GRANDVALIRA CON BINATNA",
    priceCents: 3500,
    capacity: 55,
    booked: 22,
    // Used by the ticket email; the test suite checks these match src/data/trips.ts.
    date: "2026-11-28",
    departTime: "07:00",
    meetingPoint: "Estació del Nord, Carrer d'Alí Bei 80",
  },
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
