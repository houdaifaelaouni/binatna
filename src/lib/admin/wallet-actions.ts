"use server";

import forge from "node-forge";
import { audit } from "@/lib/auth/audit";
import { assertStaff } from "@/lib/auth/staff";
import { encryptValue } from "@/lib/payments/secrets";
import { createAdminClient } from "@/lib/supabase/admin";
import { WALLET_SECRETS, type WalletSecret } from "@/lib/wallet/config";
import { parseServiceAccount } from "@/lib/wallet/google";
import { backWith } from "./redirect";

const BACK = "/admin/integraciones";

const GROUPS: Record<"google" | "apple", WalletSecret[]> = {
  google: ["GOOGLE_WALLET_ISSUER_ID", "GOOGLE_WALLET_SERVICE_ACCOUNT"],
  apple: ["APPLE_PASS_TYPE_ID", "APPLE_TEAM_ID", "APPLE_PASS_P12", "APPLE_PASS_P12_PASSWORD"],
};

const CHECKS: Partial<Record<WalletSecret, (v: string) => string | null>> = {
  GOOGLE_WALLET_ISSUER_ID: (v) =>
    /^\d{10,25}$/.test(v) ? null : "Google Wallet: el Issuer ID son solo números (unos 19).",
  GOOGLE_WALLET_SERVICE_ACCOUNT: (v) =>
    parseServiceAccount(v)
      ? null
      : "Google Wallet: pega el archivo JSON entero de la cuenta de servicio.",
  APPLE_PASS_TYPE_ID: (v) =>
    /^pass\.[\w.-]+$/.test(v) ? null : "Apple Wallet: el Pass Type ID empieza por «pass.».",
  APPLE_TEAM_ID: (v) =>
    /^[A-Z0-9]{10}$/.test(v) ? null : "Apple Wallet: el Team ID son 10 letras y números.",
};

/**
 * Owner saves the Wallet keys. Blank keeps what is saved; values go encrypted
 * to payment_credentials and are never shown again. The Apple certificate
 * comes as the .p12 file exported from Keychain, checked with its password.
 */
export async function saveWalletKeys(form: FormData) {
  const staff = await assertStaff("owner");
  const db = createAdminClient();
  const changes: { name: WalletSecret; value: string }[] = [];
  const removals: WalletSecret[] = [];
  for (const g of ["google", "apple"] as const) {
    if (form.get(`clear_${g}`) === "on") removals.push(...GROUPS[g]);
  }

  for (const name of WALLET_SECRETS) {
    if (removals.includes(name) || name === "APPLE_PASS_P12") continue;
    const value = String(form.get(name) ?? "").trim();
    if (!value) continue;
    if (value.length > 8000) backWith(BACK, { error: `${name}: valor demasiado largo.` });
    const problem = CHECKS[name]?.(value);
    if (problem) backWith(BACK, { error: problem });
    changes.push({ name, value });
  }

  const file = form.get("APPLE_PASS_P12_FILE");
  if (!removals.includes("APPLE_PASS_P12") && file instanceof File && file.size > 0) {
    if (file.size > 100_000) backWith(BACK, { error: "Apple Wallet: el .p12 pesa demasiado." });
    const b64 = Buffer.from(await file.arrayBuffer()).toString("base64");
    const password = String(form.get("APPLE_PASS_P12_PASSWORD") ?? "");
    try {
      const p12 = forge.pkcs12.pkcs12FromAsn1(
        forge.asn1.fromDer(forge.util.decode64(b64)),
        password,
      );
      const hasKey =
        (p12.getBags({ bagType: forge.pki.oids.pkcs8ShroudedKeyBag })[
          forge.pki.oids.pkcs8ShroudedKeyBag
        ]?.length ?? 0) +
          (p12.getBags({ bagType: forge.pki.oids.keyBag })[forge.pki.oids.keyBag]?.length ?? 0) >
        0;
      if (!hasKey) throw new Error("no key");
    } catch {
      backWith(BACK, {
        error:
          "Apple Wallet: no se puede abrir el .p12 (¿contraseña correcta? ¿incluye la clave privada?).",
      });
    }
    changes.push({ name: "APPLE_PASS_P12", value: b64 });
  }

  if (!changes.length && !removals.length)
    backWith(BACK, { error: "No has escrito ninguna clave nueva." });
  if (changes.length) {
    const { error } = await db.from("payment_credentials").upsert(
      changes.map((c) => ({ name: c.name, value: encryptValue(c.value), updated_by: staff.id })),
      { onConflict: "name" },
    );
    if (error) backWith(BACK, { error: `No se pudo guardar: ${error.message}` });
  }
  if (removals.length) {
    const { error } = await db.from("payment_credentials").delete().in("name", removals);
    if (error) backWith(BACK, { error: `No se pudo quitar: ${error.message}` });
  }
  await audit(staff.id, "wallet.keys", "payment_credentials", null, {
    saved: changes.map((c) => c.name),
    removed: removals,
  });
  backWith(BACK, { ok: "wallet" });
}
