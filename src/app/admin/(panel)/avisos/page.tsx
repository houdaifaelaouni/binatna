import type { Metadata } from "next";
import { AlertRulesEditor } from "@/components/admin/alert-rules-editor";
import { Flash } from "@/components/admin/flash";
import { TelegramPanel } from "@/components/admin/telegram-panel";
import { PageTitle } from "@/components/admin/ui";
import { saveAlertRules } from "@/lib/admin/alert-actions";
import { requireStaff } from "@/lib/auth/staff";
import { emailConfig, ownerEmail } from "@/lib/email/config";
import { loadAlertData, loadAlertRules } from "@/lib/ops/alert-data";
import { telegramConfig } from "@/lib/notify/telegram";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Avisos" };

/** Owner-only: when Binatna should tell the owner about departures, requests and checkouts. */
export default async function AlertsAdmin({ searchParams }: PageProps<"/admin/avisos">) {
  await requireStaff("avisos");
  const { ok, error } = await searchParams;
  const db = createAdminClient();
  const [rules, data] = await Promise.all([loadAlertRules(db), loadAlertData(db)]);
  const [email, owner, telegram] = await Promise.all([
    emailConfig(),
    ownerEmail(),
    telegramConfig(),
  ]);
  const emailReady = Boolean(email && owner);
  return (
    <>
      <PageTitle
        description={
          <>
            Elige cuándo quieres enterarte de lo que pasa. Los avisos activos salen en el Panel, y
            los de email llegan a tu correo cada mañana a las 8.
            {!emailReady && " (Los emails aún no salen: falta configurar el envío de correo.)"}
          </>
        }
      >
        Avisos
      </PageTitle>
      <Flash ok={ok} error={error} />
      <TelegramPanel hasToken={Boolean(telegram.token)} chats={telegram.chats} />
      <AlertRulesEditor initial={rules} data={data} action={saveAlertRules} />
    </>
  );
}
