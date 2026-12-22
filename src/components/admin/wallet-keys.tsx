import { Button } from "@/components/admin/button";
import { Checkbox, Input, Textarea } from "@/components/admin/fields";
import { ConnectCard } from "@/components/admin/connect-card";
import { PasswordInput } from "@/components/admin/password-input";
import { saveWalletKeys } from "@/lib/admin/wallet-actions";
import {
  appleWalletReady,
  googleWalletReady,
  savedWalletSecrets,
  walletEnv,
  type WalletSecret,
} from "@/lib/wallet/config";

/**
 * Admin > Integraciones > Wallet: the keys behind the "Añadir a Google
 * Wallet" and "Añadir a Apple Wallet" buttons of the e-ticket.
 */
export async function WalletKeys() {
  const [saved, env] = await Promise.all([savedWalletSecrets(), walletEnv()]);
  const hint = (k: WalletSecret) =>
    saved[k] ? "Guardado (cifrado)" : process.env[k] ? "En Vercel" : "Falta";
  return (
    <form id="wallet" action={saveWalletKeys} autoComplete="off" className="mt-10 scroll-mt-24">
      <div className="mb-4">
        <h2 className="text-md font-semibold tracking-tight text-fg-primary">
          Tickets en el móvil (Wallet)
        </h2>
        <p className="mt-0.5 text-sm text-fg-tertiary">
          Con estas claves, cada ticket muestra «Añadir a Google Wallet» y «Añadir a Apple Wallet».
          Sin ellas, los botones no salen. Se guardan cifradas y no se vuelven a mostrar.
        </p>
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        <ConnectCard
          mark="G"
          name="Google Wallet"
          active={googleWalletReady(env)}
          events={[
            ["Ticket del evento", "Excursión, fecha, embarque y salida"],
            ["Código QR", "El mismo QR de embarque que el PDF"],
            ["Punto de encuentro", "Con el enlace a Google Maps"],
          ]}
          help="Google Pay & Wallet Console > Google Wallet API: el Issuer ID está arriba. La cuenta de servicio se crea en Google Cloud y se añade como usuario del emisor."
          id={
            <Input
              label="Issuer ID"
              name="GOOGLE_WALLET_ISSUER_ID"
              inputMode="numeric"
              placeholder={saved.GOOGLE_WALLET_ISSUER_ID ?? "3388000000012345678"}
            />
          }
        >
          <Textarea
            label="Clave JSON de la cuenta de servicio"
            name="GOOGLE_WALLET_SERVICE_ACCOUNT"
            spellCheck={false}
            placeholder={hint("GOOGLE_WALLET_SERVICE_ACCOUNT")}
            className="font-mono text-xs"
          />
          <Checkbox label="Quitar las claves de Google Wallet" name="clear_google" />
        </ConnectCard>

        <ConnectCard
          mark="A"
          name="Apple Wallet"
          active={appleWalletReady(env)}
          events={[
            ["Pase de evento", "Excursión, fecha, embarque, salida y pasajero"],
            ["Código QR", "El mismo QR de embarque que el PDF"],
            ["Aviso en la pantalla", "Recordatorio cerca del punto de encuentro"],
          ]}
          help="developer.apple.com > Certificates, IDs & Profiles > Identifiers > Pass Type IDs. Crea el certificado, ábrelo en Llavero y expórtalo como .p12."
          id={
            <Input
              label="Pass Type ID"
              name="APPLE_PASS_TYPE_ID"
              placeholder={saved.APPLE_PASS_TYPE_ID ?? "pass.com.binatnaa.ticket"}
            />
          }
        >
          <Input
            label="Team ID"
            name="APPLE_TEAM_ID"
            placeholder={saved.APPLE_TEAM_ID ?? "ABCDE12345"}
          />
          <Input
            label="Certificado (.p12)"
            name="APPLE_PASS_P12_FILE"
            type="file"
            accept=".p12,application/x-pkcs12"
            hint={hint("APPLE_PASS_P12")}
          />
          <PasswordInput
            label="Contraseña del .p12"
            name="APPLE_PASS_P12_PASSWORD"
            autoComplete="off"
            placeholder={hint("APPLE_PASS_P12_PASSWORD")}
          />
          <Checkbox label="Quitar las claves de Apple Wallet" name="clear_apple" />
        </ConnectCard>
      </div>
      <div className="mt-6 flex justify-end">
        <Button type="submit">Guardar Wallet</Button>
      </div>
    </form>
  );
}
