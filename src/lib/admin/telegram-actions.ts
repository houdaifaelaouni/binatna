"use server";

import { audit } from "@/lib/auth/audit";
import { assertStaff } from "@/lib/auth/staff";
import {
  bookingAlertText,
  clearTelegram,
  connectTelegramChats,
  saveTelegramToken,
  sendTelegram,
} from "@/lib/notify/telegram";
import { createAdminClient } from "@/lib/supabase/admin";
import { backWith } from "./redirect";

const BACK = "/admin/avisos";
const fail = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** Owner pastes the bot token from @BotFather. */
export async function saveTelegramBot(form: FormData) {
  const staff = await assertStaff("avisos");
  const token = String(form.get("token") ?? "").trim();
  if (!/^\d+:[\w-]{30,}$/.test(token)) {
    backWith(BACK, { error: "Ese token no parece válido. Cópialo entero desde @BotFather." });
  }
  let username = "";
  try {
    username = await saveTelegramToken(token);
  } catch (e) {
    backWith(BACK, { error: `Telegram no acepta ese token: ${fail(e)}` });
  }
  await audit(staff.id, "telegram.token", "settings", null, { bot: username });
  backWith(BACK, { ok: "telegram_bot" });
}

/** Link every phone that wrote to the bot, then send a first message. */
export async function connectTelegram() {
  const staff = await assertStaff("avisos");
  let count = 0;
  try {
    count = (await connectTelegramChats()).length;
  } catch (e) {
    backWith(BACK, { error: `No se pudo conectar: ${fail(e)}` });
  }
  if (count === 0) {
    backWith(BACK, {
      error:
        "Aún no hay ningún móvil. Abre tu bot en Telegram, pulsa Iniciar y vuelve a pulsar Conectar.",
    });
  }
  await sendTelegram("✅ Binatna: este móvil ya recibe un aviso por cada reserva pagada.");
  await audit(staff.id, "telegram.connect", "settings", null, { chats: count });
  backWith(BACK, { ok: "telegram_conectado" });
}

/** Example alert built from the latest paid booking. */
export async function testTelegram() {
  await assertStaff("avisos");
  const { data } = await createAdminClient()
    .from("bookings")
    .select("id")
    .eq("status", "paid")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  const example = data ? await bookingAlertText(data.id).catch(() => null) : null;
  const sent = await sendTelegram(
    `🧪 PRUEBA (ejemplo con la última reserva)\n\n${example ?? "Binatna: aviso de prueba."}`,
  );
  if (!sent) backWith(BACK, { error: "No se pudo enviar. Revisa el token y conecta tu móvil." });
  backWith(BACK, { ok: "telegram_prueba" });
}

/** Stop the phone alerts. */
export async function disconnectTelegram() {
  const staff = await assertStaff("avisos");
  await clearTelegram();
  await audit(staff.id, "telegram.clear", "settings", null, {});
  backWith(BACK, { ok: "telegram_quitado" });
}
