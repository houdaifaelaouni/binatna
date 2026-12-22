import { createHash } from "node:crypto";
import forge from "node-forge";
import { DEFAULT_MEETING_COORDS, mapCoordinates } from "@/lib/tickets/maps";
import type { PassData } from "./pass-data";
import { zipStore } from "./zip";

/*
 * Apple Wallet .pkpass: pass.json + images + manifest.json (SHA-1 of every
 * file) + signature (detached PKCS#7 of the manifest, signed with the Pass
 * Type ID certificate and Apple's WWDR intermediate).
 * https://developer.apple.com/documentation/walletpasses/building-a-pass
 */

export type AppleSigner = {
  passTypeId: string;
  teamId: string;
  cert: forge.pki.Certificate;
  key: forge.pki.PrivateKey;
  wwdr: forge.pki.Certificate;
};

/** Reads the pass certificate + key out of the .p12 exported from Keychain (base64). */
export function signerFromP12(
  p12Base64: string,
  password: string,
  wwdrPem: string,
  ids: { passTypeId: string; teamId: string },
): AppleSigner {
  const der = forge.util.decode64(p12Base64.replace(/\s+/g, ""));
  const p12 = forge.pkcs12.pkcs12FromAsn1(forge.asn1.fromDer(der), password);
  const certBag = p12.getBags({ bagType: forge.pki.oids.certBag })[forge.pki.oids.certBag] ?? [];
  const keyBag =
    p12.getBags({ bagType: forge.pki.oids.pkcs8ShroudedKeyBag })[
      forge.pki.oids.pkcs8ShroudedKeyBag
    ] ??
    p12.getBags({ bagType: forge.pki.oids.keyBag })[forge.pki.oids.keyBag] ??
    [];
  const cert = certBag.find((b) => b.cert)?.cert;
  const key = keyBag.find((b) => b.key)?.key;
  if (!cert || !key) throw new Error("The .p12 has no certificate or private key");
  return { ...ids, cert, key, wwdr: forge.pki.certificateFromPem(wwdrPem) };
}

type PassField = {
  key: string;
  label: string;
  value: string | number;
  attributedValue?: string;
  textAlignment?: string;
};
const field = (
  key: string,
  label: string,
  value: string | number,
  extra: Omit<PassField, "key" | "label" | "value"> = {},
): PassField => ({
  key,
  label,
  value,
  ...extra,
});

export function applePassJson(signer: Pick<AppleSigner, "passTypeId" | "teamId">, d: PassData) {
  const where = mapCoordinates(d.mapUrlRaw) ?? DEFAULT_MEETING_COORDS;
  return {
    formatVersion: 1,
    passTypeIdentifier: signer.passTypeId,
    teamIdentifier: signer.teamId,
    serialNumber: d.serial,
    organizationName: "Binatna",
    description: `Ticket Binatna: ${d.title}`,
    // Owner's logo is navy on transparent: a light pass keeps it exactly as supplied.
    backgroundColor: "rgb(255,255,255)",
    foregroundColor: "rgb(4,34,75)",
    labelColor: "rgb(0,56,130)",
    relevantDate: d.boardingAt,
    expirationDate: new Date(Date.parse(d.endsAt ?? d.startsAt) + 24 * 3600_000).toISOString(),
    locations: [{ ...where, relevantText: `Tu bus sale a las ${d.departureTime}` }],
    barcodes: [
      {
        format: "PKBarcodeFormatQR",
        message: d.qr,
        messageEncoding: "iso-8859-1",
        altText: d.reference,
      },
    ],
    eventTicket: {
      headerFields: [field("date", "FECHA", d.dateLabel)],
      primaryFields: [field("event", "EXCURSIÓN", d.title)],
      secondaryFields: [
        field("boarding", "EMBARQUE", d.boardingTime),
        field("departure", "SALIDA", d.departureTime),
        d.seat
          ? field("pax", "BILLETE", `${d.seat.n}/${d.seat.of}`, {
              textAlignment: "PKTextAlignmentRight",
            })
          : field("pax", "VIAJEROS", d.travellers, { textAlignment: "PKTextAlignmentRight" }),
      ],
      auxiliaryFields: [
        field("holder", "PASAJERO", d.holder),
        field("ref", "REFERENCIA", d.reference, { textAlignment: "PKTextAlignmentRight" }),
      ],
      backFields: [
        field("meeting", "Punto de encuentro", `${d.meetingPoint}\n${d.mapsUrl}`, {
          attributedValue: `${d.meetingPoint}<br><a href="${d.mapsUrl}">Abrir en Google Maps</a>`,
        }),
        field(
          "times",
          "Horario",
          [
            `Embarque ${d.boardingTime} · Salida ${d.departureTime}`,
            d.returnTime ? `Regreso aprox. ${d.returnTime}` : "",
          ]
            .filter(Boolean)
            .join("\n"),
        ),
        field("passengers", "Pasajeros", d.passengers.map((p, i) => `${i + 1}. ${p}`).join("\n")),
        field("ticket", "Tu ticket", d.ticketUrl, {
          attributedValue: `<a href="${d.ticketUrl}">Ver el ticket en la web</a>`,
        }),
        field("contact", "¿Dudas?", d.contact),
      ],
    },
  };
}

const sha1 = (data: Uint8Array) => createHash("sha1").update(data).digest("hex");

/** Detached PKCS#7 signature of the manifest, DER bytes. */
function sign(signer: AppleSigner, manifest: Buffer): Buffer {
  const p7 = forge.pkcs7.createSignedData();
  p7.content = forge.util.createBuffer(manifest.toString("binary"));
  p7.addCertificate(signer.cert);
  p7.addCertificate(signer.wwdr);
  p7.addSigner({
    key: signer.key as forge.pki.rsa.PrivateKey,
    certificate: signer.cert,
    digestAlgorithm: forge.pki.oids.sha256,
    authenticatedAttributes: [
      { type: forge.pki.oids.contentType, value: forge.pki.oids.data },
      { type: forge.pki.oids.messageDigest },
      // forge fills the signing time with "now" when the value is left out.
      { type: forge.pki.oids.signingTime },
    ],
  });
  p7.sign({ detached: true });
  return Buffer.from(forge.asn1.toDer(p7.toAsn1()).getBytes(), "binary");
}

/** The .pkpass bytes. `images` maps file names (icon.png, logo@2x.png…) to PNG bytes. */
export function buildPkpass(
  signer: AppleSigner,
  d: PassData,
  images: Record<string, Uint8Array>,
): Buffer {
  const files: Record<string, Uint8Array> = {
    "pass.json": Buffer.from(JSON.stringify(applePassJson(signer, d)), "utf8"),
    ...images,
  };
  const manifest = Buffer.from(
    JSON.stringify(Object.fromEntries(Object.entries(files).map(([n, b]) => [n, sha1(b)]))),
    "utf8",
  );
  return zipStore([
    ...Object.entries(files).map(([name, data]) => ({ name, data })),
    { name: "manifest.json", data: manifest },
    { name: "signature", data: sign(signer, manifest) },
  ]);
}
