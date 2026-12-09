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
  /** Paid online now per place; the rest of the price is paid on the day of the trip. */
  depositCents?: number;
  /** Past trip: hidden from the catalogue, kept so old bookings still show its name. */
  archived?: boolean;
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
  route?: string[]; // stops for the route strip
};

export const TRIPS: Trip[] = [
  {
    id: "village-de-noel",
    boardName: "LE BARCARÈS · NOËL",
    title: "VILLAGE DE NOËL DE LE BARCARÈS 🎄 CON BINATNA",
    region: "Le Barcarès · sur de Francia",
    blurb: "Un día de Navidad en el sur de Francia: el gran pueblo navideño de Le Barcarès, junto al mar. Casitas de madera, luces, abetos nevados, casas de jengibre gigantes, pista de hielo y puestos de dulces y vino caliente. Autocar de ida y vuelta desde Barcelona, entrada al recinto y guía de Binatna incluidos.",
    highlights: [
      "Autocar de ida y vuelta desde Barcelona",
      "Entrada al Village de Noël incluida",
      "Guía de Binatna durante todo el día",
      "Tarde libre de 12:30 a 19:30 para ir a tu ritmo",
      "Trae tu DNI o pasaporte en vigor (vamos a Francia)",
    ],
    priceCents: 4000,
    depositCents: 3000,
    capacity: 50,
    booked: 0,
    meetingPoint: "Plaza España, Barcelona",
    departTime: "10:00",
    returnTime: "22:00",
    date: "2026-12-12",
    duration: "12 h",
    scene: "coast",
    route: ["Barcelona", "Le Barcarès", "Barcelona"],
    photos: [
      { src: "/photos/noel/01.jpg", alt: "Muñeco de jengibre gigante iluminado en el Village de Noël de Le Barcarès" },
      { src: "/photos/noel/02.jpg", alt: "Papá Noel y abetos nevados frente al paquebote Lydia, Le Barcarès" },
      { src: "/photos/noel/03.jpg", alt: "Tiovivo navideño de sillas voladoras" },
      { src: "/photos/noel/04.jpg", alt: "Casa de jengibre iluminada entre abetos nevados" },
      { src: "/photos/noel/05.jpg", alt: "Familia paseando entre los grandes árboles de Navidad iluminados" },
      { src: "/photos/noel/06.jpg", alt: "Bola de nieve gigante con el taller de los pasteleros de Navidad" },
      { src: "/photos/noel/07.jpg", alt: "Tobogán gigante de Navidad con el trineo de Papá Noel" },
    ],
    program: [
      { time: "10:00", title: "Salida desde Barcelona", detail: "Encuentro en Plaza España 15 minutos antes. El autocar sale puntual.", icon: "bus" },
      { time: "12:30", title: "Llegada a Le Barcarès", detail: "Entramos al Village de Noël con la entrada ya incluida.", icon: "market" },
      { time: "12:30", title: "Tarde libre en el pueblo navideño", detail: "Casetas, luces, pista de hielo, atracciones y puestos de comida. El guía te indica la hora y el punto de reencuentro.", icon: "guide" },
      { time: "19:30", title: "Regreso a Barcelona", detail: "Salimos del recinto a la hora indicada.", icon: "bus" },
      { time: "22:00", title: "Llegada a Barcelona", detail: "Hora aproximada, según el tráfico.", icon: "home" },
    ],
  },
  {
    id: "andorra",
    archived: true,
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
    date: "2026-11-28", // confirmed by the owner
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

/** Bank fee added to online payments. Must match FEE_RATE in server/trips.mjs. */
export const FEE_RATE = 0.03;

/** Trips on sale, by date. */
export const ON_SALE: Trip[] = TRIPS.filter((t) => !t.archived).sort((a, b) => a.date.localeCompare(b.date));

/** Mirrors breakdown() in server/trips.mjs; the server's numbers are the ones charged. */
export function breakdown(trip: Trip, places: number) {
  const nowPerPlaceCents = trip.depositCents ?? trip.priceCents;
  const baseCents = nowPerPlaceCents * places;
  const feeCents = trip.depositCents ? Math.round(baseCents * FEE_RATE) : 0;
  return { priceCents: trip.priceCents, nowPerPlaceCents, baseCents, feeCents, totalCents: baseCents + feeCents, laterCents: (trip.priceCents - nowPerPlaceCents) * places };
}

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
