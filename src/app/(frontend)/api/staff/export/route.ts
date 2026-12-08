import ExcelJS from 'exceljs'
import { headers } from 'next/headers'
import { getClient } from '@/lib/payload'

const STATUS: Record<string, string> = { pending_payment: 'Pago online sin terminar', to_call: 'Por llamar', confirmed: 'Confirmada', paid: 'Pagada', cancelled: 'Cancelada' }
const METHOD: Record<string, string> = { card: 'Tarjeta', bizum: 'Bizum', later: 'Más tarde' }

export async function GET(req: Request) {
  const payload = await getClient()
  const { user } = await payload.auth({ headers: await headers() })
  if (!user) return new Response('Unauthorized', { status: 401 })
  const id = new URL(req.url).searchParams.get('trip')
  if (!id) return new Response('trip required', { status: 400 })
  const trip = await payload.findByID({ collection: 'trips', id, locale: 'es', depth: 0, overrideAccess: true })
  const bookings = await payload.find({ collection: 'bookings', where: { trip: { equals: id } }, sort: 'createdAt', pagination: false, limit: 0, depth: 1, locale: 'es', overrideAccess: true })
  const waitlist = await payload.find({ collection: 'waitlist', where: { trip: { equals: id } }, sort: 'createdAt', pagination: false, limit: 0, overrideAccess: true })

  const wb = new ExcelJS.Workbook()
  const ws = wb.addWorksheet('Viajeros')
  ws.columns = [
    { header: 'Reserva', key: 'ref', width: 14 },
    { header: 'Estado', key: 'status', width: 22 },
    { header: 'Nombre', key: 'name', width: 28 },
    { header: 'Teléfono', key: 'phone', width: 18 },
    { header: 'Email', key: 'email', width: 28 },
    { header: 'Salida', key: 'pickup', width: 24 },
    { header: 'Pago', key: 'method', width: 12 },
    { header: 'Total reserva (€)', key: 'total', width: 16 },
    { header: 'Pagado (€)', key: 'paid', width: 12 },
    { header: 'Pendiente (€)', key: 'remaining', width: 14 },
    { header: 'Idioma', key: 'locale', width: 8 },
    { header: 'Fecha reserva', key: 'created', width: 18 },
    { header: 'Notas', key: 'notes', width: 30 },
  ]
  ws.getRow(1).font = { bold: true }
  for (const b of bookings.docs) {
    const pickup = b.departurePoint && typeof b.departurePoint === 'object' ? b.departurePoint.name : ''
    ;(b.travellers ?? []).forEach((t, i) => {
      const first = i === 0
      ws.addRow({
        ref: b.reference,
        status: STATUS[b.status] ?? b.status,
        name: t.name,
        phone: t.phone,
        email: first ? b.contactEmail : '',
        pickup,
        method: METHOD[b.paymentMethod ?? ''] ?? '',
        total: first ? b.amountTotal : null,
        paid: first ? b.amountPaid : null,
        remaining: first ? (b.amountTotal ?? 0) - (b.amountPaid ?? 0) : null,
        locale: b.locale,
        created: new Date(b.createdAt).toLocaleString('es-ES', { timeZone: 'Europe/Madrid' }),
        notes: first ? b.notes : '',
      })
    })
  }
  const wl = wb.addWorksheet('Lista de espera')
  wl.columns = [
    { header: 'Nombre', key: 'name', width: 28 },
    { header: 'Teléfono', key: 'phone', width: 18 },
    { header: 'Email', key: 'email', width: 28 },
    { header: 'Plazas', key: 'seats', width: 8 },
    { header: 'Contactado', key: 'contacted', width: 12 },
  ]
  wl.getRow(1).font = { bold: true }
  for (const w of waitlist.docs) wl.addRow({ name: w.name, phone: w.phone, email: w.email, seats: w.seats, contacted: w.contacted ? 'Sí' : 'No' })

  const buf = await wb.xlsx.writeBuffer()
  const name = `${trip.slug}-${String(trip.startDate).slice(0, 10)}.xlsx`
  return new Response(buf as ArrayBuffer, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="${name}"`,
    },
  })
}
