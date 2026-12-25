import { Button } from "@/components/admin/button";
import { PasswordInput } from "@/components/admin/password-input";
import { Panel, StatusBadge } from "@/components/admin/ui";
import {
  connectTelegram,
  disconnectTelegram,
  saveTelegramBot,
  testTelegram,
} from "@/lib/admin/telegram-actions";
import type { TelegramChat } from "@/lib/notify/telegram";

/** Admin → Avisos: phone alert (Telegram) for every paid booking. */
export function TelegramPanel({ hasToken, chats }: { hasToken: boolean; chats: TelegramChat[] }) {
  const on = hasToken && chats.length > 0;
  return (
    <Panel
      title="Aviso en el móvil por cada reserva"
      badge={
        <StatusBadge tone={on ? "success" : "neutral"}>{on ? "Activo" : "Desactivado"}</StatusBadge>
      }
      description="Cada vez que alguien paga una reserva te llega una notificación de Telegram: quién ha reservado, cuántas plazas, cuántas quedan en esa salida y en las demás."
    >
      <ol className="mb-5 list-decimal space-y-1 ps-5 text-sm text-tertiary">
        <li>Instala Telegram en tu móvil.</li>
        <li>
          Abre el chat con @BotFather, escribe /newbot, ponle un nombre (por ejemplo Binatna Avisos)
          y copia el token que te da.
        </li>
        <li>Pega el token aquí abajo y guarda.</li>
        <li>Abre tu bot nuevo en Telegram y pulsa Iniciar.</li>
        <li>Vuelve aquí y pulsa Conectar mi móvil.</li>
      </ol>

      <form action={saveTelegramBot} autoComplete="off" className="mb-5 flex flex-col gap-3">
        <PasswordInput
          label="Token del bot"
          name="token"
          autoComplete="off"
          placeholder={hasToken ? "Guardado (pega otro para cambiarlo)" : "123456789:AA…"}
        />
        <div>
          <Button type="submit">Guardar token</Button>
        </div>
      </form>

      {hasToken && (
        <div className="flex flex-wrap items-center gap-2">
          <form action={connectTelegram}>
            <Button type="submit" variant="secondary">
              Conectar mi móvil
            </Button>
          </form>
          {chats.length > 0 && (
            <form action={testTelegram}>
              <Button type="submit" variant="secondary">
                Enviar prueba
              </Button>
            </form>
          )}
          <form action={disconnectTelegram}>
            <Button type="submit" variant="tertiary">
              Quitar avisos
            </Button>
          </form>
        </div>
      )}
      {chats.length > 0 && (
        <p className="mt-3 text-sm text-tertiary">
          Móviles conectados: {chats.map((c) => c.name).join(", ")}
        </p>
      )}
    </Panel>
  );
}
