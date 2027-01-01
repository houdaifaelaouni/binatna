# Guía del panel de Tripcelona

Esta guía explica cómo gestionar la web desde el panel (`/admin`) sin ayuda
técnica. Al final hay una lista de ejercicios para la sesión de formación.

## Entrar

1. Ve a `https://tripcelona.com/admin` e inicia sesión con tu email y
   contraseña.
2. Recomendado: activa la verificación en dos pasos en **Mi cuenta**
   (con Google Authenticator o similar).

Hay dos tipos de cuenta:

- **Propietario**: lo ve todo (reservas, datos de clientes, pagos, ajustes,
  equipo, páginas legales).
- **Editor**: edita textos, fotos, blog y preguntas frecuentes. No ve
  reservas ni datos personales, ni cambia precios o plazas.

## Panel de inicio

- **Estado de la web (24 h)**: un resumen de las últimas 24 horas. Si dice
  «Todo en orden», no hace falta hacer nada. Si aparece un aviso **P0**, es
  urgente: sigue lo que dice el aviso o avisa al desarrollador.
  - Reservas iniciadas, pagadas, conversión y abandonadas.
  - Emails enviados.
- **Solicitudes nuevas**: presupuestos y mensajes sin responder.
- **Próximas salidas** con plazas ocupadas, y las últimas reservas.

## Excursiones y salidas (Excursiones)

- **Cambiar textos o fotos**: abre la excursión, edita y pulsa **Guardar**.
  La web se actualiza al momento.
- **Añadir una salida**: en la sección **Salidas**, rellena fecha, hora de
  salida y regreso, plazas y precio, y guarda.
- **Cambiar el precio o las plazas** de una salida: edita la fila y guarda.
  Las reservas ya pagadas mantienen su precio.
- **Cerrar la venta** de una salida sin cancelarla: cambia **Venta** a «Cerrada».
- **Cancelar una salida** (mal tiempo, pocos viajeros): botón **Cancelar
  salida y reembolsar**. Reembolsa todas las reservas pagadas con tarjeta,
  libera las plazas y envía un email a cada cliente. No se puede deshacer.

## Reservas

- **Ver una reserva**: Reservas → busca por referencia (`TC-2026-…`),
  nombre o email.
- **Reenviar un email** al cliente (confirmación, etc.): en la reserva,
  sección **Emails** → **Reenviar**.
- **Reembolsar**: sección **Acciones** → **Reembolsar reserva**. Devuelve el
  pago con tarjeta por Redsys, libera las plazas y avisa al cliente. El dinero
  llega al cliente en unos días, según su banco.
- **Cancelar sin reembolso**: sección **Acciones** → **Cancelar sin
  reembolso**. El ticket y su QR dejan de valer, el nombre sale de la lista y
  las plazas se liberan. Si la salida estaba completa, sigue cerrada en la
  web: para venderlas, ponla **Abierta** en Salidas. No devuelve el dinero ni
  avisa al cliente.
- **Reserva por teléfono o en efectivo**: Reservas → **Nueva reserva manual**. Elige la
  salida, los viajeros y la forma de pago (efectivo o transferencia).
  Marca si quieres que el cliente reciba el email de confirmación.
- **Pagado completo a mano**: si un cliente ya te ha pagado todo, abre su
  reserva manual → **Acciones** → **Marcar pagado completo**. Su ticket deja de
  pedir efectivo al subir; las demás reservas no cambian. No envía ningún
  email: para mandarle el ticket, usa después **Reenviar** → Confirmación.
- **Reservas abandonadas**: el cliente empezó y no pagó. Las plazas se
  liberan solas a los 15 minutos. Puedes escribirle si quieres.

## Solicitudes (presupuestos y mensajes)

- Cada solicitud de «Crea tu tour» y cada mensaje de contacto queda guardado
  aquí, aunque falle el email de aviso.
- Cambia el **estado** (Nueva → Presupuestada → Ganada / Perdida) y añade
  **notas internas** (el cliente no las ve).
- Responde al cliente por email o WhatsApp desde tu correo habitual.

## Blog, páginas y preguntas frecuentes

- **Nueva entrada**: Blog → **Nueva entrada**. Escribe título, URL, resumen,
  portada y el texto. Guarda como **borrador**, revisa con **Vista previa**, y
  cuando esté lista cambia el estado a **Publicado** y guarda.
- **Páginas** (Sobre nosotros, legales…): igual que el blog. Las páginas
  legales solo las puede cambiar el propietario.
- **Preguntas frecuentes**: añade, edita, ordena (número de orden) o
  archiva.

## Medios (fotos)

- **Subir una foto**: Medios → elige el archivo (hasta 10 MB) y escribe el
  **texto alternativo** (qué se ve en la foto; lo usan los lectores de
  pantalla y Google). La web la optimiza sola.
- Una foto que se usa en alguna página no se puede borrar; primero quítala
  de donde se usa.

## Ajustes (solo propietario)

- **Contacto**: teléfono, WhatsApp, email y punto de salida que aparecen en
  toda la web.
- **Redes sociales**: enlaces que salen en el pie de página.
- **Aviso en la web**: una franja arriba de todas las páginas (por ejemplo
  «Salidas de diciembre a la venta»). Desactívalo cuando ya no haga falta.
- **Formulario «Crea tu tour»**: extras que se ofrecen y la nota sobre
  grupos.
- **Datos legales**: titular, NIF y domicilio. Rellenan los textos legales.

## Equipo (solo propietario)

- **Invitar** a alguien: email y rol (editor o propietario). Recibe un email
  para crear su contraseña.
- **Quitar el acceso**: en su fila, elige «Quitar acceso» en Rol y guarda. Pierde el acceso al
  momento.

## Qué hacer si…

| Situación | Qué hacer |
| --- | --- |
| Un cliente dice que pagó y no recibió el email | Busca la reserva. Si está **Pagada**, reenvía la confirmación. Si está **Pendiente**, el pago no llegó: pídele el justificante y revisa el portal del banco. |
| El panel muestra un aviso P0 | Sigue la indicación del aviso. Si no se resuelve en una hora, avisa al desarrollador. |
| Una salida sale como completa y no lo está | Revisa las reservas de esa salida. Si el aviso P0 de plazas retenidas está activo, avisa al desarrollador. |
| Quieres cambiar algo que no está en el panel | Pídelo al desarrollador (diseño, nuevas secciones, idiomas). |

## Ejercicios de la formación

Hazlos sin ayuda; marca cada uno cuando te salga bien.

- [ ] Iniciar sesión y activar la verificación en dos pasos.
- [ ] Leer el **Estado de la web** y explicar qué significa cada número.
- [ ] Añadir una salida nueva a una excursión con precio y plazas.
- [ ] Cambiar el precio de una salida y comprobarlo en la web.
- [ ] Crear una reserva manual en efectivo.
- [ ] Reembolsar una reserva de prueba.
- [ ] Reenviar el email de confirmación de una reserva.
- [ ] Responder una solicitud de presupuesto y marcarla como Presupuestada.
- [ ] Publicar una entrada del blog con portada, y verla en la web.
- [ ] Subir una foto con texto alternativo.
- [ ] Activar y desactivar el aviso en la web.
- [ ] Invitar a un editor y quitarle el acceso.

Formación hecha el: ____________  Por: ____________
