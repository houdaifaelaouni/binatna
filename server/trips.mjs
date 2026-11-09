// Server-side source of truth for prices and capacities.
// Keep in sync with src/data/trips.ts (the test suite checks the prices match).
export const TRIPS = {
  montserrat: { title: "Montserrat y bodega de cava", priceCents: 5900, capacity: 50, booked: 31 },
  "costa-brava": { title: "Calas de la Costa Brava y Tossa de Mar", priceCents: 6500, capacity: 50, booked: 38 },
  andorra: { title: "Día de compras en Andorra", priceCents: 3500, capacity: 55, booked: 22 },
  girona: { title: "Girona casco antiguo y Besalú", priceCents: 3500, capacity: 30, booked: 12 },
  pyrenees: { title: "Vall de Núria y los Pirineos", priceCents: 7900, capacity: 40, booked: 26 },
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
