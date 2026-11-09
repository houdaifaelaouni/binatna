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
    title: "Montserrat & cava cellar",
    region: "Bages · Penedès",
    blurb: "Serrated peaks, the monastery and its boys' choir, then a cellar tour and tasting in the Penedès on the way home.",
    highlights: ["Rack railway up the mountain", "Escolania choir (Mon–Fri)", "Cava tasting, three glasses"],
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
    title: "Costa Brava coves & Tossa de Mar",
    region: "La Selva · Baix Empordà",
    blurb: "Walk the walled Vila Vella of Tossa, take the glass-bottom boat along the cliffs and swim in a pine-ringed cove.",
    highlights: ["Glass-bottom boat ride", "Vila Vella walls", "Free time on the beach"],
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
    title: "Andorra shopping day",
    region: "Principality of Andorra",
    blurb: "Straight up through the Cadí tunnel to Andorra la Vella for a full day of tax-free shopping along Meritxell.",
    highlights: ["Five hours in Andorra la Vella", "Tax-free shopping", "Bring your passport or ID"],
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
    title: "Girona old town & Besalú",
    region: "Gironès · Garrotxa",
    blurb: "The coloured houses on the Onyar, the cathedral steps, the Jewish quarter, then the Romanesque bridge at Besalú.",
    highlights: ["Guided walk of the Barri Vell", "Besalú medieval bridge", "Lunch at your own pace"],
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
    title: "Vall de Núria & the Pyrenees",
    region: "Ripollès",
    blurb: "A rack train climbs to the high valley of Núria at 2,000 m. Lake walks, mountain lunch and a stop in Ribes on the way down.",
    highlights: ["Cremallera rack train included", "Lake and meadow walks", "Mountain lunch included"],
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
