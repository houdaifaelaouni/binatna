export type Pass = { code: string; seat: number; passenger: string; issuedAt: string; boardedAt: string | null };
export type RequestStatus = "awaiting_payment" | "paid" | "underpaid";
export type BookingRequest = {
  id: string;
  tripId: string;
  tripTitle: string;
  places: number;
  name: string;
  amountCents: number;
  /** What is charged online: the online part, the 3% bank fee and the total (null for an unknown trip). */
  breakdown: { priceCents: number; nowPerPlaceCents: number; baseCents: number; feeCents: number; totalCents: number; laterCents: number } | null;
  paidCents: number | null;
  status: RequestStatus;
  createdAt: string;
  paidAt: string | null;
  passes: Pass[];
  /** Only on POST /api/passes/claim: true emailed, false the send failed, null no mailer configured. */
  emailSent?: boolean | null;
};
export type StaffRequest = BookingRequest & { email: string; phone: string; stripeEmail: string | null };
export type PassDetails = Pass & { requestId: string; tripId: string; tripTitle: string; places: number; valid: boolean };
/** A server-side key the owner can set from /dashboard/integrations. The value is never returned. */
export type Integration = {
  name: string;
  label: string;
  help: string;
  url: string | null;
  secret: boolean;
  configured: boolean;
  source: "db" | "env" | null;
  updatedAt: string | null;
};

export class ApiError extends Error {
  constructor(public status: number, public body: any) {
    super(body?.message || body?.error || `HTTP ${status}`);
  }
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    credentials: "same-origin",
    headers: { "content-type": "application/json", ...(init?.headers || {}) },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, body);
  return body as T;
}

export const api = {
  health: () => call<{ ok: boolean; webhookConfigured: boolean; staffPinConfigured: boolean }>("/api/health"),
  createRequest: (b: { id?: string; tripId: string; places: number; name: string; email: string; phone: string }) =>
    call<BookingRequest>("/api/requests", { method: "POST", body: JSON.stringify(b) }),
  tripSold: (tripId: string) => call<{ tripId: string; paidPlaces: number }>(`/api/trips/${encodeURIComponent(tripId)}/sold`),
  checkout: (id: string) => call<{ provider: "redsys" | "stripe"; url: string; fields?: Record<string, string> }>(`/api/requests/${encodeURIComponent(id)}/checkout`, { method: "POST" }),
  /** After paying: Stripe's session id, or the signed Ds_* parameters Redsys adds to the return URL (or nothing). */
  confirmPayment: (id: string, proof: Record<string, string>) =>
    call<BookingRequest & { error?: string }>(`/api/requests/${encodeURIComponent(id)}/confirm`, { method: "POST", body: JSON.stringify(proof) }),
  getRequest: (id: string) => call<BookingRequest>(`/api/requests/${encodeURIComponent(id)}`),
  lookup: (b: { email: string; reference?: string; sessionId?: string }) =>
    call<BookingRequest>("/api/requests/lookup", { method: "POST", body: JSON.stringify(b) }),
  claimPasses: (b: { sessionId?: string; tripId: string; places?: number; name: string; email: string; phone?: string }) =>
    call<BookingRequest & { emailSent?: boolean | null }>("/api/passes/claim", { method: "POST", body: JSON.stringify(b) }),
  getPass: (code: string) => call<PassDetails>(`/api/passes/${encodeURIComponent(code)}`),
  board: (code: string, pin: string) =>
    call<Pass & { ok: true }>(`/api/passes/${encodeURIComponent(code)}/board`, { method: "POST", headers: { "x-staff-pin": pin } }),
  staffLogin: (pin: string) => call<{ ok: true }>("/api/staff/login", { method: "POST", body: JSON.stringify({ pin }) }),
  staffSession: () => call<{ authenticated: boolean; staffPinConfigured: boolean }>("/api/staff/session"),
  staffLogout: () => call<{ ok: true }>("/api/staff/logout", { method: "POST" }),
  staffRequests: () => call<{ requests: StaffRequest[] }>("/api/staff/requests"),
  integrations: () => call<{ integrations: Integration[] }>("/api/staff/integrations"),
  setIntegration: (name: string, value: string) =>
    call<{ integrations: Integration[] }>("/api/staff/integrations", { method: "POST", body: JSON.stringify({ name, value }) }),
};
