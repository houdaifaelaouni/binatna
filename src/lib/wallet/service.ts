import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { TicketBundle } from "@/lib/booking/passengers";
import { siteUrl } from "@/lib/seo/site-url";
import { buildPkpass, signerFromP12 } from "./apple";
import { appleWalletReady, googleWalletReady, walletEnv } from "./config";
import { googleSaveUrl, parseServiceAccount } from "./google";
import { passData } from "./pass-data";

const WWDR_URL = "https://www.apple.com/certificateauthority/AppleWWDRCAG4.cer";
let wwdrCache: string | null = null;

/** Apple's public WWDR G4 intermediate (APPLE_WWDR_PEM overrides the download). */
async function wwdrPem(): Promise<string> {
  if (process.env.APPLE_WWDR_PEM) return process.env.APPLE_WWDR_PEM;
  if (wwdrCache) return wwdrCache;
  const res = await fetch(WWDR_URL, { cache: "force-cache" });
  if (!res.ok) throw new Error(`WWDR download failed: ${res.status}`);
  const der = Buffer.from(await res.arrayBuffer()).toString("base64");
  wwdrCache = `-----BEGIN CERTIFICATE-----\n${der.match(/.{1,64}/g)?.join("\n")}\n-----END CERTIFICATE-----\n`;
  return wwdrCache;
}

const APPLE_IMAGES = [
  "icon.png",
  "icon@2x.png",
  "icon@3x.png",
  "logo.png",
  "logo@2x.png",
  "logo@3x.png",
];

async function appleImages(): Promise<Record<string, Uint8Array>> {
  const out: Record<string, Uint8Array> = {};
  for (const name of APPLE_IMAGES) {
    try {
      out[name] = await readFile(path.join(process.cwd(), "public/brand/wallet", name));
    } catch {
      const res = await fetch(`${siteUrl()}/brand/wallet/${name}`);
      if (res.ok) out[name] = new Uint8Array(await res.arrayBuffer());
    }
  }
  if (!out["icon.png"]) throw new Error("Apple Wallet icon.png missing");
  return out;
}

const lineOf = (bundle: TicketBundle, reference: string) =>
  bundle.lines.find((l) => l.reference === reference) ?? bundle.lines[0];

/** The Google Wallet save link of one ticket, or null while the keys are missing. */
export async function googleWalletLink(
  bundle: TicketBundle,
  reference: string,
  seat?: number | null,
) {
  const env = await walletEnv();
  if (!googleWalletReady(env)) return null;
  const account = parseServiceAccount(env.GOOGLE_WALLET_SERVICE_ACCOUNT ?? "");
  if (!account) throw new Error("GOOGLE_WALLET_SERVICE_ACCOUNT is not a service account JSON key");
  return googleSaveUrl(
    env.GOOGLE_WALLET_ISSUER_ID!.trim(),
    account,
    passData(bundle, lineOf(bundle, reference), seat),
  );
}

/** The .pkpass of one ticket, or null while the keys are missing. */
export async function appleWalletPass(
  bundle: TicketBundle,
  reference: string,
  seat?: number | null,
) {
  const env = await walletEnv();
  if (!appleWalletReady(env)) return null;
  const signer = signerFromP12(
    env.APPLE_PASS_P12!,
    env.APPLE_PASS_P12_PASSWORD ?? "",
    await wwdrPem(),
    {
      passTypeId: env.APPLE_PASS_TYPE_ID!.trim(),
      teamId: env.APPLE_TEAM_ID!.trim(),
    },
  );
  const line = lineOf(bundle, reference);
  return {
    bytes: buildPkpass(signer, passData(bundle, line, seat), await appleImages()),
    filename: `binatna-${line.reference}${seat ? `-${seat}` : ""}.pkpass`,
  };
}
