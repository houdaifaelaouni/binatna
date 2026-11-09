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
};

export const TRIPS: Trip[] = [
  {
    id: "montserrat",
    boardName: "MONTSERRAT",
    title: "Montserrat y bodega de cava",
    region: "Bages · Penedès",
    blurb: "Picos dentados, el monasterio y su escolanía, y a la vuelta visita y cata en una bodega del Penedès.",
    highlights: ["Subida en tren cremallera", "Escolanía de Montserrat (lun–vie)", "Cata de cava, tres copas"],
    priceCents: 5900,
    capacity: 50,
    booked: 31,
    meetingPoint: "Plaça de Catalunya, Ronda de la Universitat 2",
    departTime: "08:00",
    returnTime: "18:30",
    dayOffset: 4,
    duration: "10½ h",
    scene: "mountain",
  },
  {
    id: "costa-brava",
    boardName: "TOSSA DE MAR",
    title: "Calas de la Costa Brava y Tossa de Mar",
    region: "La Selva · Baix Empordà",
    blurb: "Pasea por la Vila Vella amurallada de Tossa, recorre los acantilados en barco con fondo de cristal y báñate en una cala entre pinos.",
    highlights: ["Paseo en barco con fondo de cristal", "Murallas de la Vila Vella", "Tiempo libre en la playa"],
    priceCents: 6500,
    capacity: 50,
    booked: 38,
    meetingPoint: "Arc de Triomf, Passeig de Lluís Companys",
    departTime: "08:30",
    returnTime: "19:00",
    dayOffset: 6,
    duration: "10½ h",
    scene: "coast",
  },
  {
    id: "andorra",
    boardName: "ANDORRA",
    title: "Día de compras en Andorra",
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
  },
  {
    id: "girona",
    boardName: "GIRONA",
    title: "Girona casco antiguo y Besalú",
    region: "Gironès · Garrotxa",
    blurb: "Las casas de colores del Onyar, la escalinata de la catedral, el barrio judío y el puente románico de Besalú.",
    highlights: ["Visita guiada por el Barri Vell", "Puente medieval de Besalú", "Comida a tu aire"],
    priceCents: 3500,
    capacity: 30,
    booked: 12,
    meetingPoint: "Plaça de Catalunya, Ronda de la Universitat 2",
    departTime: "09:00",
    returnTime: "18:00",
    dayOffset: 8,
    duration: "9 h",
    scene: "town",
  },
  {
    id: "pyrenees",
    boardName: "VALL DE NÚRIA",
    title: "Vall de Núria y los Pirineos",
    region: "Ripollès",
    blurb: "Un tren cremallera sube al valle de Núria, a 2.000 m. Paseos junto al lago, comida de montaña y parada en Ribes a la bajada.",
    highlights: ["Tren cremallera incluido", "Paseos por el lago y los prados", "Comida de montaña incluida"],
    priceCents: 7900,
    capacity: 40,
    booked: 26,
    meetingPoint: "Arc de Triomf, Passeig de Lluís Companys",
    departTime: "07:30",
    returnTime: "19:30",
    dayOffset: 11,
    duration: "12 h",
    scene: "valley",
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
