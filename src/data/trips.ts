// Display data for the catalogue. Prices must match server/trips.mjs.
export type ProgramStep = { time: string; title: string; detail: string; icon: "bus" | "snow" | "city" | "guide" | "market" | "home" };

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
  date: string; // fixed departure date, YYYY-MM-DD (Barcelona local day)
  duration: string;
  scene: "mountain" | "coast" | "peaks" | "town" | "valley";
  photos?: { src: string; alt: string; credit?: string }[]; // real photos in public/photos/; the illustration is used when empty
  program?: ProgramStep[]; // the day's road map, shown on the trip page and in the form
};

export const TRIPS: Trip[] = [
  {
    id: "andorra",
    boardName: "ANDORRA · GRANDVALIRA",
    title: "VIAJE A ANDORRA 🇦🇩 Y GRANDVALIRA CON BINATNA",
    region: "Andorra · entre España y Francia",
    blurb: "Viaje a Andorra entre España y Francia: realizaremos una parada de dos horas en la estación de montaña de Granvalira para disfrutar de sus paisajes naturales y de la nieve. Posteriormente, nos trasladaremos a la capital, Andorra la Vella, donde dispondrán de tiempo libre para hacer compras y explorar la ciudad, con la opción de contar con un guía turístico para quienes lo deseen. Además, visitaremos el mercado de Navidad para disfrutar de su ambiente festivo.",
    highlights: ["2 horas en Grandvalira: nieve y paisajes de montaña", "Tiempo libre en Andorra la Vella para compras", "Guía turístico opcional", "Mercado de Navidad", "Trae tu pasaporte o DNI"],
    priceCents: 3500,
    capacity: 55,
    booked: 22,
    meetingPoint: "Estació del Nord, Carrer d'Alí Bei 80",
    departTime: "07:00",
    returnTime: "21:00",
    date: "2026-11-19", // TODO: confirm the real departure date with the owner
    duration: "14 h",
    scene: "peaks",
    photos: [
      { src: "/photos/grandvalira-pas-de-la-casa-grau-roig-3.jpg", alt: "Pistas de Grandvalira en Grau Roig", credit: "Foto: Alberto-g-rovi, CC BY 3.0, Wikimedia Commons" },
      { src: "/photos/pas-de-la-casa-hivern.jpg", alt: "Pas de la Casa nevado (Grandvalira)", credit: "Foto: Carlos Delgado, CC BY-SA 3.0, Wikimedia Commons" },
      { src: "/photos/andorra-la-vella-meritxell.jpg", alt: "Avinguda Meritxell, Andorra la Vella", credit: "Foto: FrankAndProust, CC0, Wikimedia Commons" },
      { src: "/photos/grandvalira-pas-de-la-casa-grau-roig-2.jpg", alt: "Nieve en Grandvalira", credit: "Foto: Alberto-g-rovi, CC BY 3.0, Wikimedia Commons" },
    ],
    program: [
      { time: "07:00", title: "Salida desde Barcelona", detail: "Encuentro en la Estació del Nord y salida en autocar hacia los Pirineos.", icon: "bus" },
      { time: "10:00", title: "Grandvalira", detail: "Parada de dos horas en la estación de montaña para disfrutar de los paisajes y de la nieve.", icon: "snow" },
      { time: "12:30", title: "Andorra la Vella", detail: "Llegada a la capital. Tiempo libre para hacer compras y explorar la ciudad.", icon: "city" },
      { time: "13:00", title: "Guía turístico (opcional)", detail: "Para quien lo desee, visita de la ciudad con un guía.", icon: "guide" },
      { time: "16:30", title: "Mercado de Navidad", detail: "Visita al mercado de Navidad para disfrutar de su ambiente festivo.", icon: "market" },
      { time: "18:00", title: "Regreso a Barcelona", detail: "Salida desde Andorra la Vella. Llegada prevista a Barcelona hacia las 21:00.", icon: "home" },
    ],
  },
];

export const MAX_PLACES = 10;

export function getTrip(id: string | undefined): Trip | undefined {
  return TRIPS.find((t) => t.id === id);
}

// Fixed calendar day. Built from parts (not new Date("YYYY-MM-DD"), which is UTC)
// so it never shifts by a day, and never changes with the day the page is opened.
export function departureDate(trip: Trip): Date {
  const [y, m, d] = trip.date.split("-").map(Number);
  return new Date(y, m - 1, d, 12);
}

export function placesLeft(trip: Trip): number {
  return Math.max(0, trip.capacity - trip.booked);
}
