// Display data for the catalogue. Prices must match server/trips.mjs.
export type Trip = {
  id: string;
  title: string;
  boardName: string; // short name for the departure board
  region: string;
  blurb: string;
  highlights: string[];
  priceCents: number;
  capacity: number;
  booked: number;
  meetingPoint: string;
  departTime: string;
  returnTime: string;
  dayOffset: number; // sample departure, days from today
  duration: string;
  scene: "mountain" | "coast" | "peaks" | "town" | "valley";
  photos?: { src: string; alt: string; credit?: string }[]; // real photos in public/photos/; the illustration is used when empty
};

export const TRIPS: Trip[] = [
  {
    id: "andorra",
    boardName: "ANDORRA · GRANDVALIRA",
    title: "VIAJE A ANDORRA 🇦🇩 Y GRANDVALIRA CON BINATNA",
    region: "Principado de Andorra",
    blurb: "Directos por el túnel del Cadí hasta Andorra la Vella para un día entero de compras libres de impuestos en Meritxell.",
    highlights: ["Cinco horas en Andorra la Vella", "Compras libres de impuestos", "Trae tu pasaporte o DNI"],
    priceCents: 3500,
    capacity: 55,
    booked: 22,
    meetingPoint: "Estació del Nord, Carrer d'Alí Bei 80",
    departTime: "07:00",
    returnTime: "20:30",
    dayOffset: 3,
    duration: "13½ h",
    scene: "peaks",
    photos: [],
  },
];

export const MAX_PLACES = 10;

export function getTrip(id: string | undefined): Trip | undefined {
  return TRIPS.find((t) => t.id === id);
}

export function departureDate(trip: Trip, today = new Date()): Date {
  const d = new Date(today);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + trip.dayOffset);
  return d;
}

export function placesLeft(trip: Trip): number {
  return Math.max(0, trip.capacity - trip.booked);
}
