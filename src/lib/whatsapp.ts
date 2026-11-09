const env = import.meta.env as Record<string, string | undefined>;

export const TEAM_NUMBER = (env.VITE_WHATSAPP_NUMBER || "34664219269").replace(/\D/g, "");

export function waLink(number: string, text: string) {
  return `https://wa.me/${number.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;
}

export function prettyNumber(n: string) {
  const d = n.replace(/\D/g, "");
  return d.startsWith("34") && d.length === 11 ? `+34 ${d.slice(2, 5)} ${d.slice(5, 7)} ${d.slice(7, 9)} ${d.slice(9)}` : `+${d}`;
}

// Staff payload carried in the /staff?d=… link: base64url JSON.
export type StaffPayload = { id: string; trip: string; places: number; name: string; email: string; phone: string; total: number };

export function encodePayload(p: StaffPayload): string {
  const bytes = new TextEncoder().encode(JSON.stringify(p));
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodePayload(d: string): StaffPayload | null {
  try {
    const bin = atob(d.replace(/-/g, "+").replace(/_/g, "/"));
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    const p = JSON.parse(new TextDecoder().decode(bytes));
    return p && typeof p.id === "string" ? p : null;
  } catch {
    return null;
  }
}
