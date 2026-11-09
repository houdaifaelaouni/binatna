// Per-device conveniences only. Every access is guarded: storage can be missing or blocked.
function read<T>(store: () => Storage, key: string, fallback: T): T {
  try {
    const v = store().getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}
function write(store: () => Storage, key: string, value: unknown) {
  try {
    store().setItem(key, JSON.stringify(value));
  } catch {
    /* ignore */
  }
}

export type SavedPass = { code: string; tripTitle: string; passenger: string; savedAt: string; demo?: boolean };
const SAVED = "bn_saved_passes";

export const savedPasses = () => read<SavedPass[]>(() => localStorage, SAVED, []);
export function savePass(p: Omit<SavedPass, "savedAt">) {
  const list = savedPasses().filter((x) => x.code !== p.code);
  write(() => localStorage, SAVED, [{ ...p, savedAt: new Date().toISOString() }, ...list].slice(0, 30));
}

// The open request per trip, so a second tap refreshes it instead of creating a duplicate.
const LAST_REQ = (tripId: string) => `bn_request_${tripId}`;
export const lastRequest = (tripId: string) => read<string | null>(() => localStorage, LAST_REQ(tripId), null);
export const setLastRequest = (tripId: string, id: string) => write(() => localStorage, LAST_REQ(tripId), id);

const PIN = "bn_driver_pin";
export const driverPin = () => read<string>(() => sessionStorage, PIN, "");
export const setDriverPin = (pin: string) => write(() => sessionStorage, PIN, pin);

// Old local demo checkout (preview of the pass UI, never touches the API)
export type DemoBooking = { id: string; tripId: string; places: number; name: string; codes: string[]; createdAt: string };
const DEMO = "bn_demo_bookings";
export const demoBookings = () => read<DemoBooking[]>(() => localStorage, DEMO, []);
export const demoBooking = (id: string) => demoBookings().find((b) => b.id === id);
export function saveDemoBooking(b: DemoBooking) {
  write(() => localStorage, DEMO, [b, ...demoBookings().filter((x) => x.id !== b.id)].slice(0, 20));
}
export function findDemoPass(code: string) {
  for (const b of demoBookings()) {
    const i = b.codes.indexOf(code);
    if (i >= 0) return { booking: b, seat: i + 1 };
  }
  return null;
}
