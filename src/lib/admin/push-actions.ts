"use server";

import { audit } from "@/lib/auth/audit";
import { assertStaff } from "@/lib/auth/staff";
import { bookingAlert } from "@/lib/notify/booking-alert";
import { addPushDevice, pushPublicKey, removePushDevice, sendPush } from "@/lib/notify/push";
import { createAdminClient } from "@/lib/supabase/admin";

type Sub = { endpoint: string; keys: { p256dh: string; auth: string } };

/** The key this browser subscribes with. */
export async function getPushKey(): Promise<string> {
  await assertStaff("avisos");
  return pushPublicKey();
}

/** This phone turned the alerts on. */
export async function savePushDevice(sub: Sub, label: string): Promise<{ ok: boolean }> {
  const staff = await assertStaff("avisos");
  if (!sub?.endpoint?.startsWith("https://") || !sub.keys?.p256dh || !sub.keys?.auth) {
    return { ok: false };
  }
  await addPushDevice(sub, label);
  await audit(staff.id, "push.add", "settings", null, { device: label });
  await sendPush({
    title: "Binatna",
    body: "✅ Este móvil ya recibe un aviso por cada reserva pagada.",
    url: "/admin/avisos",
  });
  return { ok: true };
}

/** This phone turned the alerts off. */
export async function deletePushDevice(endpoint: string): Promise<{ ok: boolean }> {
  const staff = await assertStaff("avisos");
  await removePushDevice(endpoint);
  await audit(staff.id, "push.remove", "settings", null, {});
  return { ok: true };
}

/** Example alert built from the latest paid booking. */
export async function sendTestPush(): Promise<{ sent: number }> {
  await assertStaff("avisos");
  const { data } = await createAdminClient()
    .from("bookings")
    .select("id")
    .eq("status", "paid")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  const example = data ? await bookingAlert(data.id).catch(() => null) : null;
  const sent = await sendPush(
    example
      ? { ...example, title: `PRUEBA · ${example.title}`, tag: "prueba" }
      : { title: "Binatna", body: "Aviso de prueba.", tag: "prueba" },
  );
  return { sent };
}
