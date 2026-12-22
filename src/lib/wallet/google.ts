import { createHash, createSign } from "node:crypto";
import { siteUrl } from "@/lib/seo/site-url";
import type { PassData } from "./pass-data";

/*
 * "Add to Google Wallet": a signed JWT that carries the event ticket class and
 * object, opened at pay.google.com/gp/v/save/<jwt>. Google creates both on
 * save, so no API call is needed. Docs:
 * https://developers.google.com/wallet/tickets/events/use-cases/jwt
 */

type ServiceAccount = { client_email: string; private_key: string; private_key_id?: string };

export function parseServiceAccount(json: string): ServiceAccount | null {
  try {
    const v = JSON.parse(json) as Partial<ServiceAccount>;
    if (typeof v.client_email !== "string" || typeof v.private_key !== "string") return null;
    if (!v.private_key.includes("PRIVATE KEY")) return null;
    return {
      client_email: v.client_email,
      private_key: v.private_key,
      private_key_id: v.private_key_id,
    };
  } catch {
    return null;
  }
}

const b64url = (v: string | Buffer) => Buffer.from(v).toString("base64url");
const text = (value: string) => ({ defaultValue: { language: "es-ES", value } });
/** Google ids allow letters, digits, ".", "_" and "-" only. */
const idPart = (v: string) => v.replace(/[^\w.-]/g, "_");
const hash = (v: unknown) =>
  createHash("sha256").update(JSON.stringify(v)).digest("hex").slice(0, 10);

const NAVY = "#0F172A";

/** The class (one per trip and date) and the object (one per ticket) of a pass. */
export function googleTicketPayload(issuerId: string, d: PassData) {
  const base = siteUrl();
  const eventClass = {
    issuerName: "Binatna",
    reviewStatus: "UNDER_REVIEW",
    eventName: text(d.title),
    logo: {
      sourceUri: { uri: `${base}/brand/wallet/google-logo.png` },
      contentDescription: text("Binatna"),
    },
    ...(d.coverUrl?.startsWith("https://")
      ? { heroImage: { sourceUri: { uri: d.coverUrl }, contentDescription: text(d.title) } }
      : {}),
    hexBackgroundColor: NAVY,
    venue: { name: text("Punto de encuentro"), address: text(d.meetingPoint) },
    dateTime: {
      start: d.startsAt,
      ...(d.endsAt ? { end: d.endsAt } : {}),
      doorsOpen: d.boardingAt,
      doorsOpenLabel: "DOORS_OPEN",
      customDoorsOpenLabel: text("Embarque"),
    },
    homepageUri: { uri: base, description: "binatnaa.com" },
  };
  const classId = `${issuerId}.${idPart(`trip-${hash([d.title, d.startsAt, d.meetingPoint, d.coverUrl])}`)}`;
  const object = {
    classId,
    state: "ACTIVE",
    ticketHolderName: d.holder,
    ticketNumber: d.reference,
    reservationInfo: { confirmationCode: d.reference },
    barcode: { type: "QR_CODE", value: d.qr, alternateText: d.reference },
    hexBackgroundColor: NAVY,
    textModulesData: [
      { id: "meeting", header: "Punto de encuentro", body: d.meetingPoint },
      {
        id: "times",
        header: "Horario",
        body: [
          `Embarque ${d.boardingTime} · Salida ${d.departureTime}`,
          d.returnTime ? `Regreso aprox. ${d.returnTime}` : null,
        ]
          .filter(Boolean)
          .join("\n"),
      },
      {
        id: "passengers",
        header: d.seat ? `Billete ${d.seat.n} de ${d.seat.of}` : `Pasajeros (${d.travellers})`,
        body: d.passengers.map((p, i) => `${i + 1}. ${p}`).join("\n"),
      },
      { id: "contact", header: "¿Dudas?", body: d.contact },
    ],
    linksModuleData: {
      uris: [
        { id: "maps", uri: d.mapsUrl, description: "Abrir el punto de encuentro en Google Maps" },
        { id: "ticket", uri: d.ticketUrl, description: "Ver el ticket en la web" },
      ],
    },
  };
  // A new object id when anything changes (passenger names, times): Google
  // keeps a saved object as it was, so the edited ticket is saved as new.
  const objectId = `${issuerId}.${idPart(`${d.serial}-${hash(object)}`)}`;
  return {
    eventTicketClasses: [{ id: classId, ...eventClass }],
    eventTicketObjects: [{ id: objectId, ...object }],
  };
}

/** The "save to Google Wallet" link of a ticket. */
export function googleSaveUrl(issuerId: string, account: ServiceAccount, d: PassData): string {
  const header = {
    alg: "RS256",
    typ: "JWT",
    ...(account.private_key_id ? { kid: account.private_key_id } : {}),
  };
  const claims = {
    iss: account.client_email,
    aud: "google",
    typ: "savetowallet",
    iat: Math.floor(Date.now() / 1000),
    origins: [siteUrl()],
    payload: googleTicketPayload(issuerId, d),
  };
  const unsigned = `${b64url(JSON.stringify(header))}.${b64url(JSON.stringify(claims))}`;
  const signature = createSign("RSA-SHA256").update(unsigned).sign(account.private_key);
  return `https://pay.google.com/gp/v/save/${unsigned}.${b64url(signature)}`;
}
