// Server-side source of truth for prices and capacities.
// Keep in sync with src/data/trips.ts (the test suite checks the prices match).
export const TRIPS = {
  montserrat: { title: "Montserrat & cava cellar", priceCents: 5900, capacity: 50, booked: 31 },
  "costa-brava": { title: "Costa Brava coves & Tossa de Mar", priceCents: 6500, capacity: 50, booked: 38 },
  andorra: { title: "Andorra shopping day", priceCents: 3500, capacity: 55, booked: 22 },
  girona: { title: "Girona old town & Besalú", priceCents: 3500, capacity: 30, booked: 12 },
  pyrenees: { title: "Vall de Núria & the Pyrenees", priceCents: 7900, capacity: 40, booked: 26 },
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
