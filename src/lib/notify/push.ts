import "server-only";
import webpush, { type PushSubscription } from "web-push";
import { decryptValue, encryptValue } from "@/lib/payments/secrets";
import { siteUrl } from "@/lib/seo/site-url";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Binatna's own phone notifications (Web Push). The owner opens the admin
 * from the iPhone Home Screen (or any browser on Android / computer),
 * presses "Activar avisos" and allows notifications. Nothing to paste.
 *
 * settings[PUSH_SETTING]: the VAPID keys (private one encrypted, made on
 * first use) and every device that turned the alerts on.
 */
export const PUSH_SETTING = "web_push";

export type PushDevice = {
  endpoint: string;
  keys: { p256dh: string; auth: string };
  label: string;
  at: string;
};
type Stored = { publicKey?: string; privateKey?: string; devices?: PushDevice[] };
export type PushMessage = { title: string; body: string; url?: string; tag?: string };

async function readStored(): Promise<Stored> {
  const { data } = await createAdminClient()
    .from("settings")
    .select("value")
    .eq("key", PUSH_SETTING)
    .maybeSingle();
  const v = (data?.value ?? {}) as Stored;
  return { ...v, devices: Array.isArray(v.devices) ? v.devices : [] };
}

async function writeStored(value: Stored) {
  const { error } = await createAdminClient()
    .from("settings")
    .upsert({ key: PUSH_SETTING, value, is_public: false }, { onConflict: "key" });
  if (error) throw new Error(error.message);
}

/** VAPID keys, created and saved the first time they are needed. */
async function vapid(): Promise<{ publicKey: string; privateKey: string; devices: PushDevice[] }> {
  const stored = await readStored();
  const priv = stored.privateKey ? decryptValue(stored.privateKey) : null;
  if (stored.publicKey && priv) {
    return { publicKey: stored.publicKey, privateKey: priv, devices: stored.devices ?? [] };
  }
  const keys = webpush.generateVAPIDKeys();
  // New keys invalidate old subscriptions: start the device list again.
  await writeStored({
    publicKey: keys.publicKey,
    privateKey: encryptValue(keys.privateKey),
    devices: [],
  });
  return { ...keys, devices: [] };
}

/** The public key the browser subscribes with. */
export async function pushPublicKey(): Promise<string> {
  return (await vapid()).publicKey;
}

export async function pushDevices(): Promise<PushDevice[]> {
  return (await readStored().catch(() => ({ devices: [] }) as Stored)).devices ?? [];
}

/** Save (or refresh) one device's subscription. */
export async function addPushDevice(sub: PushSubscription, label: string) {
  await vapid();
  const stored = await readStored();
  const devices = (stored.devices ?? []).filter((d) => d.endpoint !== sub.endpoint);
  devices.push({
    endpoint: sub.endpoint,
    keys: sub.keys,
    label: label.slice(0, 60),
    at: new Date().toISOString(),
  });
  await writeStored({ ...stored, devices });
}

export async function removePushDevice(endpoint: string) {
  const stored = await readStored();
  await writeStored({
    ...stored,
    devices: (stored.devices ?? []).filter((d) => d.endpoint !== endpoint),
  });
}

/** Send to every device; forget the ones the browser has dropped. Returns how many got it. */
export async function sendPush(message: PushMessage): Promise<number> {
  const { publicKey, privateKey, devices } = await vapid();
  if (devices.length === 0) return 0;
  const options = {
    vapidDetails: { subject: siteUrl(), publicKey, privateKey },
    TTL: 24 * 3600,
    urgency: "high" as const,
  };
  const payload = JSON.stringify(message);
  const gone: string[] = [];
  let sent = 0;
  await Promise.all(
    devices.map(async (d) => {
      try {
        await webpush.sendNotification(d, payload, options);
        sent++;
      } catch (error) {
        const status = (error as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) gone.push(d.endpoint);
        else console.error("[push] send failed", status, error);
      }
    }),
  );
  if (gone.length) {
    const stored = await readStored();
    await writeStored({
      ...stored,
      devices: (stored.devices ?? []).filter((d) => !gone.includes(d.endpoint)),
    });
  }
  return sent;
}
