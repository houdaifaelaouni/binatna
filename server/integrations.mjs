// The server-side keys the owner can set from /dashboard/integrations.
// A value saved there wins over the same environment variable, so a key can be rotated without a
// redeploy. Only the names listed here are accepted; add a line to expose another integration.
// Never add a VITE_ key here: those are baked into the browser bundle at build time.
export const INTEGRATIONS = [
  {
    name: "RESEND_API_KEY",
    label: "Resend · clave de API",
    help: "Envía el billete por email en cuanto se emite. Se crea en Resend → API Keys.",
    url: "https://resend.com/api-keys",
    secret: true,
  },
  {
    name: "EMAIL_FROM",
    label: "Resend · remitente",
    help: "Remitente del correo, por ejemplo «Binatna <billetes@tudominio.com>». El dominio debe estar verificado en Resend; vacío usa onboarding@resend.dev, que solo entrega a tu propio email.",
    url: "https://resend.com/domains",
    secret: false,
  },
  {
    name: "STRIPE_WEBHOOK_SECRET",
    label: "Stripe · webhook secret",
    help: "Comprueba la firma de Stripe y emite los billetes al pagar. Sin él, el formulario de después del pago entrega el billete sin comprobar el pago.",
    url: "https://dashboard.stripe.com/webhooks",
    secret: true,
  },
];
