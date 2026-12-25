import { Alert, Toast } from "./alert";

const MESSAGES: Record<string, string> = {
  guardado: "Cambios guardados. La web pública ya muestra la nueva versión.",
  salida_creada: "Salida creada.",
  foto_anadida: "Foto añadida.",
  foto_quitada: "Foto quitada de la excursión.",
  foto_portada: "Foto principal actualizada.",
  foto_orden: "Orden de las fotos actualizado.",
  salida_cancelada: "Salida cancelada.",
  reenviado: "Email reenviado.",
  reembolsado: "Reserva reembolsada.",
  cancelada: "Reserva cancelada y plazas liberadas.",
  anonimizado: "Datos personales anonimizados.",
  creada: "Reserva creada.",
  invitado: "Persona añadida. Si no tenía cuenta, le hemos enviado una invitación por email.",
  acceso: "Acceso guardado. Ya ve solo las secciones marcadas.",
  acceso_quitado: "Acceso quitado. Su sesión se ha cerrado.",
  rol: "Rol actualizado.",
  "solo-propietario": "Esa sección es solo para el propietario.",
  publicado: "Publicado. La web pública ya muestra la nueva versión.",
  borrador: "Borrador guardado. No se ve en la web hasta que lo publiques.",
  archivado: "Archivado. Ya no se ve en la web.",
  eliminado: "Eliminado.",
  subido: "Imagen subida.",
  estado: "Solicitud actualizada.",
  restaurado: "Textos originales restaurados.",
  ajustes: "Ajustes guardados. La web ya muestra los nuevos datos.",
  telegram_bot:
    "Token del bot guardado. Ahora abre tu bot en Telegram, pulsa Iniciar y luego Conectar mi móvil.",
  telegram_conectado: "Móvil conectado. Te hemos enviado un primer mensaje en Telegram.",
  telegram_prueba: "Aviso de prueba enviado a Telegram.",
  telegram_quitado: "Avisos de Telegram quitados.",
  claves: "Claves de pago guardadas (cifradas). Ya se usan para cobrar.",
  embarcado: "Viajero marcado como embarcado.",
  checkin_deshecho: "Embarque deshecho.",
  integraciones: "Integraciones guardadas. Los píxeles se activan en la web en un minuto.",
  landing_creada: "Landing creada como borrador. Ya se puede diseñar.",
  avisos: "Avisos guardados.",
  wallet: "Claves de Wallet guardadas. Los botones salen en los tickets ahora mismo.",
};

/**
 * Result of a form post, driven by ?ok= / ?error=. Errors stay inline above
 * the form; successes show as a toast.
 */
export function Flash({ ok, error }: { ok?: string | string[]; error?: string | string[] }) {
  const okKey = Array.isArray(ok) ? ok[0] : ok;
  const err = Array.isArray(error) ? error[0] : error;
  if (err)
    return (
      <Alert tone="error" title="No se ha podido guardar" className="mb-6">
        {err}
      </Alert>
    );
  if (okKey && MESSAGES[okKey]) return <Toast key={okKey} message={MESSAGES[okKey]} />;
  return null;
}
