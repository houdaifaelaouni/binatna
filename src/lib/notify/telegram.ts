import "server-only";
import { getBookingDetails } from "@/lib/booking/details";
import { pickupLabel } from "@/lib/booking/pickup";
import { decryptValue, encryptValue } from "@/lib/payments/secrets";
import { siteUrl } from "@/lib/seo/site-url";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatDateShort, formatPrice } from "@/lib/tours/format";

/**
 * Phone alerts for the owner through a Telegram bot (free, instant push on
 * iPhone and Android). The owner pastes the bot token in Admin → Avisos,
 * writes to the bot once and presses "Conectar"; from then on every paid
 * booking sends a message: who booked, how many seats, how many are left.
 *
 * Stored in settings[TELEGRAM_SETTING]: the token encrypted, and the chats
 * that receive the alerts. TELEGRAM_BOT_TOKEN in Vercel works too.
 */
export const TELEGRAM_SETTING = "telegram_alerts";

export type TelegramChat = { id: number; name: string };
type Stored = { token?: string; chats?: TelegramChat[] };

async function readStored(): Promise<Stored> {
  const { data } = await createAdminClient()
    .from("settings")
    .select("value")
    .eq("key", TELEGRAM_SETTING)
    .maybeSingle();
  const value = (data?.value ?? {}) as Stored;
  return {
    token: typeof value.token === "string" ? value.token : undefined,
    chats: Array.isArray(value.chats) ? value.chats.filter((c) => typeof c?.id === "number") : [],
  };
}

async function writeStored(value: Stored) {
  const { error } = await createAdminClient()
    .from("settings")
    .upsert({ key: TELEGRAM_SETTING, value, is_public: false }, { onConflict: "key" });
  if (error) throw new Error(error.message);
}

/** The bot token (saved in the admin wins over Vercel) and the connected chats. */
export async function telegramConfig(): Promise<{ token: string | null; chats: TelegramChat[] }> {
  const stored = await readStored().catch(() => ({}) as Stored);
  const saved = stored.token ? decryptValue(stored.token) : null;
  return {
    token: saved || process.env.TELEGRAM_BOT_TOKEN?.trim() || null,
    chats: stored.chats ?? [],
  };
}

async function call<T>(token: string, method: string, body?: object): Promise<T> {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body ?? {}),
    signal: AbortSignal.timeout(8000),
  });
  const json = (await res.json().catch(() => null)) as {
    ok?: boolean;
    result?: T;
    description?: string;
  } | null;
  if (!json?.ok) throw new Error(json?.description ?? `Telegram ${method} HTTP ${res.status}`);
  return json.result as T;
}

/** Save a new token (checked with Telegram first). Keeps chats only if the bot is the same. */
export async function saveTelegramToken(token: string): Promise<string> {
  const me = await call<{ username: string }>(token, "getMe");
  const stored = await readStored();
  const old = stored.token ? decryptValue(stored.token) : null;
  const sameBot = old?.split(":")[0] === token.split(":")[0];
  await writeStored({ token: encryptValue(token), chats: sameBot ? stored.chats : [] });
  return me.username;
}

/** Forget the token and the chats: alerts stop. */
export async function clearTelegram() {
  await writeStored({});
}

/**
 * Add every private chat that wrote to the bot recently (Telegram keeps
 * messages for 24 h). Returns the chats now connected.
 */
export async function connectTelegramChats(): Promise<TelegramChat[]> {
  const { token, chats } = await telegramConfig();
  if (!token) throw new Error("Falta el token del bot.");
  type Update = {
    message?: { chat: { id: number; type: string; first_name?: string; username?: string } };
  };
  const updates = await call<Update[]>(token, "getUpdates", { allowed_updates: ["message"] });
  const found = new Map(chats.map((c) => [c.id, c]));
  for (const u of updates) {
    const chat = u.message?.chat;
    if (chat?.type === "private" && !found.has(chat.id)) {
      found.set(chat.id, {
        id: chat.id,
        name: chat.first_name || chat.username || String(chat.id),
      });
    }
  }
  const next = [...found.values()];
  const stored = await readStored();
  await writeStored({ ...stored, chats: next });
  return next;
}

/** Send one text to every connected chat. False when nothing is set up. */
export async function sendTelegram(text: string): Promise<boolean> {
  const { token, chats } = await telegramConfig();
  if (!token || chats.length === 0) return false;
  const results = await Promise.allSettled(
    chats.map((c) =>
      call(token, "sendMessage", { chat_id: c.id, text, disable_web_page_preview: true }),
    ),
  );
  for (const r of results) {
    if (r.status === "rejected") console.error("[telegram] send failed", r.reason);
  }
  return results.some((r) => r.status === "fulfilled");
}

const seatWord = (n: number) => (n === 1 ? "1 plaza" : `${n} plazas`);
type Dep = { capacity: number; seats_taken: number; status: string };
const leftText = (d: Dep) => {
  const left = Math.max(d.capacity - d.seats_taken, 0);
  return left === 0 || d.status === "sold_out" ? "COMPLETA 🔴" : `quedan ${left} de ${d.capacity}`;
};
/** "Pas de la Casa: un día de nieve y compras" → "Pas de la Casa" */
const shortTitle = (title: string) => title.split(":")[0].trim();

/**
 * The alert for one paid booking. First line: Binatna, who booked how many
 * seats on which trip and what is left on it. Then the boarding point and a
 * list of every other upcoming departure with its seats left.
 */
export async function bookingAlertText(bookingId: string): Promise<string | null> {
  const booking = await getBookingDetails({ id: bookingId });
  if (!booking) return null;
  const { data: upcoming } = await createAdminClient()
    .from("tour_departures")
    .select("id, starts_at, capacity, seats_taken, status, tours!inner(title)")
    .gt("starts_at", new Date().toISOString())
    .neq("status", "cancelled")
    .eq("tours.status", "published")
    .order("starts_at");
  const deps = upcoming ?? [];
  const own = deps.find((d) => d.id === booking.departure.id);
  const day = formatDateShort(booking.departure.startsAt);
  const people = booking.travellers === 1 ? "1 persona" : `${booking.travellers} personas`;

  const lines = [
    `🔔 Binatna: ${people} ${booking.travellers === 1 ? "ha reservado" : "han reservado"} en ${shortTitle(booking.tour.title)} (${day})` +
      (own ? `, ${leftText(own)}.` : "."),
    "",
    `👤 ${booking.customerName}${booking.phone ? ` · ${booking.phone}` : ""}`,
    `🎟️ ${seatWord(booking.travellers)} · ${formatPrice(booking.totalCents)} · ${booking.reference}`,
  ];
  if (booking.pickupPoint) lines.push(`📍 Sube en ${pickupLabel(booking.pickupPoint)}`);

  const others = deps.filter((d) => d.id !== booking.departure.id);
  if (others.length) {
    lines.push("", "Otras salidas:");
    for (const d of others) {
      lines.push(
        `• ${shortTitle(d.tours.title)} (${formatDateShort(d.starts_at)}): ${leftText(d)}`,
      );
    }
  }
  lines.push("", `${siteUrl()}/admin/reservas/${booking.id}`);
  return lines.join("\n");
}

/** Phone alert for each paid booking. Never throws: a failed alert must not break a payment. */
export async function notifyBookingsPaid(ids: string[]) {
  for (const id of ids) {
    try {
      const text = await bookingAlertText(id);
      if (text) await sendTelegram(text);
    } catch (error) {
      console.error(`[telegram] alert for booking ${id} failed`, error);
    }
  }
}
