import { createVerify, generateKeyPairSync } from "node:crypto";
import forge from "node-forge";
import { describe, expect, it } from "vitest";
import type { TicketBundle } from "@/lib/booking/passengers";
import { mapCoordinates, meetingMapHref } from "@/lib/tickets/maps";
import { applePassJson, buildPkpass, signerFromP12 } from "@/lib/wallet/apple";
import { googleSaveUrl, googleTicketPayload, parseServiceAccount } from "@/lib/wallet/google";
import { passData } from "@/lib/wallet/pass-data";
import { crc32 } from "@/lib/wallet/zip";

const bundle: TicketBundle = {
  completedAt: null,
  booking: {
    id: "00000000-0000-4000-8000-000000000001",
    reference: "BN-2026-0042",
    status: "paid",
    customerName: "Núria Puig",
    email: "nuria@example.com",
    phone: null,
    travellers: 2,
    totalCents: 7200,
    onlineCents: 7200,
    pickupNote: null,
    pickupPoint: null,
    cart: null,
    departure: {
      id: "d1",
      startsAt: "2026-12-27T07:00:00Z",
      endsAt: "2026-12-27T20:00:00Z",
      status: "open",
    },
    tour: {
      slug: "andorra",
      title: "Andorra la Vella + Grandvalira",
      meetingPoint: null,
      mapUrl: null,
      pickupPoints: [],
      packingList: [],
      durationMinutes: null,
    },
  },
  lines: [
    {
      bookingId: "00000000-0000-4000-8000-000000000001",
      reference: "BN-2026-0042",
      slug: "andorra",
      title: "Andorra la Vella + Grandvalira",
      startsAt: "2026-12-27T07:00:00Z",
      endsAt: "2026-12-27T20:00:00Z",
      travellers: 2,
      meetingPoint: "Arc de Triomf, junto a la Estació del Nord.",
      mapUrl: "https://maps.app.goo.gl/V7QCXqumeqdD4YBFA",
      coverUrl: "/photos/tours/andorra/01.jpg",
      passengers: [],
      totalCents: 7200,
      onlineCents: 7200,
    },
  ],
};
const data = passData(bundle, bundle.lines[0]);

describe("meeting point links", () => {
  it("uses the trip's Maps link, else a search for the text", () => {
    expect(meetingMapHref({ mapUrl: "https://maps.app.goo.gl/x", meetingPoint: "A" })).toBe(
      "https://maps.app.goo.gl/x",
    );
    expect(meetingMapHref({ mapUrl: null, meetingPoint: "Arc de Triomf" })).toContain(
      "query=Arc%20de%20Triomf",
    );
  });
  it("reads coordinates from long links only", () => {
    expect(mapCoordinates("https://www.google.com/maps?q=41.3953346,2.1839347")).toEqual({
      latitude: 41.3953346,
      longitude: 2.1839347,
    });
    expect(mapCoordinates("https://maps.app.goo.gl/V7QCXqumeqdD4YBFA")).toBeNull();
  });
});

describe("pass data", () => {
  it("boards 15 minutes before and names the buyer", () => {
    expect(data.boardingTime).toBe("07:45");
    expect(data.departureTime).toBe("08:00");
    expect(data.holder).toBe("Núria Puig");
    expect(data.passengers).toEqual(["Núria Puig", "Pasajero 2"]);
    expect(data.coverUrl).toMatch(/^https?:\/\/.+\/photos\/tours\/andorra\/01\.jpg$/);
  });
});

describe("Google Wallet", () => {
  const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const pem = privateKey.export({ type: "pkcs8", format: "pem" }).toString();
  const account = parseServiceAccount(
    JSON.stringify({ client_email: "w@x.iam.gserviceaccount.com", private_key: pem }),
  )!;

  it("rejects what is not a service account key", () => {
    expect(parseServiceAccount("{}")).toBeNull();
    expect(parseServiceAccount("nope")).toBeNull();
  });

  it("signs a save link with the class and the ticket", () => {
    const url = googleSaveUrl("3388000000012345678", account, data);
    expect(url.startsWith("https://pay.google.com/gp/v/save/")).toBe(true);
    const [h, p, s] = url.split("/").pop()!.split(".");
    expect(
      createVerify("RSA-SHA256").update(`${h}.${p}`).verify(publicKey, Buffer.from(s, "base64url")),
    ).toBe(true);
    const claims = JSON.parse(Buffer.from(p, "base64url").toString());
    expect(claims.typ).toBe("savetowallet");
    const obj = claims.payload.eventTicketObjects[0];
    expect(obj.classId).toBe(claims.payload.eventTicketClasses[0].id);
    expect(obj.id).toMatch(/^3388000000012345678\.[\w.-]+$/);
    expect(obj.barcode.alternateText).toBe("BN-2026-0042");
    expect(obj.linksModuleData.uris[0].uri).toBe("https://maps.app.goo.gl/V7QCXqumeqdD4YBFA");
  });

  it("gives an edited ticket a new object id", () => {
    const a = googleTicketPayload("1", data).eventTicketObjects[0].id;
    const b = googleTicketPayload("1", { ...data, holder: "Otra" }).eventTicketObjects[0].id;
    expect(a).not.toBe(b);
  });
});

function selfSigned(
  cn: string,
  issuer?: { cert: forge.pki.Certificate; key: forge.pki.rsa.PrivateKey },
) {
  const keys = forge.pki.rsa.generateKeyPair(1024);
  const cert = forge.pki.createCertificate();
  cert.publicKey = keys.publicKey;
  cert.serialNumber = "01";
  cert.validity.notBefore = new Date(Date.now() - 86400_000);
  cert.validity.notAfter = new Date(Date.now() + 86400_000);
  cert.setSubject([{ name: "commonName", value: cn }]);
  cert.setIssuer([{ name: "commonName", value: issuer ? "WWDR test" : cn }]);
  cert.sign(issuer?.key ?? keys.privateKey, forge.md.sha256.create());
  return { cert, key: keys.privateKey };
}

describe("Apple Wallet", () => {
  const wwdr = selfSigned("WWDR test");
  const pass = selfSigned("Pass Type ID: pass.com.tripcelona.ticket", wwdr);
  const p12 = forge.asn1
    .toDer(forge.pkcs12.toPkcs12Asn1(pass.key, [pass.cert], "secret", { algorithm: "3des" }))
    .getBytes();
  const signer = signerFromP12(
    forge.util.encode64(p12),
    "secret",
    forge.pki.certificateToPem(wwdr.cert),
    {
      passTypeId: "pass.com.tripcelona.ticket",
      teamId: "ABCDE12345",
    },
  );

  it("describes the ticket as an event pass", () => {
    const json = applePassJson(signer, data);
    expect(json.eventTicket.primaryFields[0].value).toBe("Andorra la Vella + Grandvalira");
    expect(json.barcodes[0].altText).toBe("BN-2026-0042");
    expect(json.eventTicket.backFields[0].attributedValue).toContain("maps.app.goo.gl");
  });

  it("zips pass.json, images, manifest and a signature over the manifest", () => {
    const icon = new Uint8Array([137, 80, 78, 71]);
    const zip = buildPkpass(signer, data, { "icon.png": icon });
    expect(zip.readUInt32LE(0)).toBe(0x04034b50);
    const names: string[] = [];
    for (
      let i = zip.indexOf("PK\x01\x02", 0, "latin1");
      i >= 0;
      i = zip.indexOf("PK\x01\x02", i + 4, "latin1")
    ) {
      names.push(zip.subarray(i + 46, i + 46 + zip.readUInt16LE(i + 28)).toString());
    }
    expect(names).toEqual(
      expect.arrayContaining(["pass.json", "icon.png", "manifest.json", "signature"]),
    );
  });

  it("crc32 matches the reference value", () => {
    expect(crc32(new TextEncoder().encode("123456789"))).toBe(0xcbf43926);
  });
});

describe("per-passenger pass", () => {
  it("holds only that passenger and a QR that boards only their seat", () => {
    const one = passData(bundle, bundle.lines[0], 2);
    expect(one.holder).toBe("Pasajero 2");
    expect(one.passengers).toEqual(["Pasajero 2"]);
    expect(one.seat).toEqual({ n: 2, of: 2 });
    expect(one.qr).toMatch(/\/admin\/billetes\/BN-2026-0042\?p=2$/);
    expect(one.serial).not.toBe(data.serial);
    expect(data.seat).toBeNull();
  });
});
