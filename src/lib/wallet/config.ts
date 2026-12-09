import "server-only";
import { decryptValue } from "@/lib/payments/secrets";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Wallet keys, saved encrypted from Admin > Integraciones > Wallet (same
 * encrypted table as the payment keys) or set as Vercel variables. The
 * "Add to Google Wallet" / "Add to Apple Wallet" buttons only show once the
 * keys of that wallet exist.
 *
 * Google Wallet: issuer id (Google Pay & Wallet Console) + the JSON key of a
 * service account added to that issuer.
 * Apple Wallet: Pass Type ID + Team ID + the pass certificate as .p12
 * (base64) and its password. Apple's WWDR G4 intermediate ships with the code.
 */
export const WALLET_SECRETS = [
  "GOOGLE_WALLET_ISSUER_ID",
  "GOOGLE_WALLET_SERVICE_ACCOUNT",
  "APPLE_PASS_TYPE_ID",
  "APPLE_TEAM_ID",
  "APPLE_PASS_P12",
  "APPLE_PASS_P12_PASSWORD",
] as const;
export type WalletSecret = (typeof WALLET_SECRETS)[number];
export type WalletEnv = Record<WalletSecret, string | undefined>;

export async function savedWalletSecrets(): Promise<Partial<Record<WalletSecret, string>>> {
  try {
    const { data, error } = await createAdminClient()
      .from("payment_credentials")
      .select("name, value")
      .in("name", [...WALLET_SECRETS]);
    if (error || !data) return {};
    const out: Partial<Record<WalletSecret, string>> = {};
    for (const row of data) {
      const plain = decryptValue(row.value);
      if (plain) out[row.name as WalletSecret] = plain;
    }
    return out;
  } catch {
    return {};
  }
}

/** Each key: saved in the admin, else the Vercel variable of the same name. */
export async function walletEnv(): Promise<WalletEnv> {
  const saved = await savedWalletSecrets();
  return Object.fromEntries(
    WALLET_SECRETS.map((k) => [k, saved[k] || process.env[k] || undefined]),
  ) as WalletEnv;
}

export const googleWalletReady = (env: WalletEnv) =>
  Boolean(env.GOOGLE_WALLET_ISSUER_ID && env.GOOGLE_WALLET_SERVICE_ACCOUNT);

export const appleWalletReady = (env: WalletEnv) =>
  Boolean(env.APPLE_PASS_TYPE_ID && env.APPLE_TEAM_ID && env.APPLE_PASS_P12);

/** Which wallet buttons a ticket shows. */
export async function walletAvailability(): Promise<{ google: boolean; apple: boolean }> {
  const env = await walletEnv();
  return { google: googleWalletReady(env), apple: appleWalletReady(env) };
}
