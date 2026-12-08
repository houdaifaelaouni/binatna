import type { CollectionConfig } from 'payload'
import { G, L } from '../lib/labels'
import { makeReference, makeToken } from '../lib/ids'
import { notifyBooking } from '../lib/notify'

export const BOOKING_STATUSES = ['pending_payment', 'to_call', 'confirmed', 'paid', 'cancelled'] as const
export type BookingStatus = (typeof BOOKING_STATUSES)[number]

const isStaff = ({ req }: { req: { user?: unknown } }) => Boolean(req.user)

export const Bookings: CollectionConfig = {
  slug: 'bookings',
  labels: { singular: L('حجز', 'Reserva', 'Réservation'), plural: G.bookings },
  admin: {
    useAsTitle: 'reference',
    group: G.bookings,
    defaultColumns: ['reference', 'trip', 'contactName', 'seats', 'status', 'amountPaid', 'createdAt'],
    listSearchableFields: ['reference', 'contactName', 'contactPhone', 'contactEmail'],
  },
  access: { read: isStaff, create: isStaff, update: isStaff, delete: isStaff },
  defaultSort: '-createdAt',
  hooks: {
    beforeChange: [
      async ({ data, operation, req, originalDoc }) => {
        if (operation === 'create') {
          data.reference = data.reference || makeReference()
          data.accessToken = data.accessToken || makeToken()
        }
        const travellers = (data.travellers ?? originalDoc?.travellers ?? []) as { name?: string; phone?: string }[]
        data.seats = Math.max(1, travellers.length)
        if (travellers[0]) {
          data.contactName = travellers[0].name
          data.contactPhone = travellers[0].phone
        }
        const tripId = typeof data.trip === 'object' && data.trip ? data.trip.id : data.trip
        if (data.amountTotal == null && (operation === 'create' || originalDoc?.amountTotal == null) && tripId) {
          const trip = await req.payload.findByID({ collection: 'trips', id: tripId, depth: 0, req })
          data.amountTotal = (trip.price ?? 0) * data.seats
        }
        if (data.status === 'paid' && (data.amountPaid ?? 0) < (data.amountTotal ?? 0) && originalDoc?.status !== 'paid' && data.paymentMethod !== 'later') {
          data.amountPaid = data.amountTotal
        }
        return data
      },
    ],
    afterChange: [
      async ({ doc, previousDoc, operation, req, context }) => {
        if (context?.skipNotify) return doc
        const becameConfirmed = doc.status !== previousDoc?.status && ['paid', 'confirmed', 'to_call'].includes(doc.status)
        if (operation === 'create' ? doc.status !== 'pending_payment' : becameConfirmed) {
          // Fire and forget: a mail outage must never block a booking.
          notifyBooking(req.payload, doc.id).catch((e) => req.payload.logger.error(e, 'notifyBooking failed'))
        }
        return doc
      },
    ],
  },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'reference', type: 'text', unique: true, index: true, label: L('المرجع', 'Referencia', 'Référence'), admin: { readOnly: true } },
        {
          name: 'status',
          type: 'select',
          required: true,
          defaultValue: 'to_call',
          label: L('الحالة', 'Estado', 'Statut'),
          options: [
            { value: 'pending_payment', label: L('كيتسنى الخلاص أونلاين', 'Esperando pago online', 'Paiement en ligne en attente') },
            { value: 'to_call', label: L('خاص نتاصلو بيه', 'Por llamar', 'À appeler') },
            { value: 'confirmed', label: L('مأكد (ما خلصش كامل)', 'Confirmada (pago pendiente)', 'Confirmée (paiement en attente)') },
            { value: 'paid', label: L('مخلص', 'Pagada', 'Payée') },
            { value: 'cancelled', label: L('ملغي', 'Cancelada', 'Annulée') },
          ],
        },
      ],
    },
    { name: 'trip', type: 'relationship', relationTo: 'trips', required: true, index: true, label: L('الرحلة', 'Viaje', 'Voyage') },
    {
      name: 'travellers',
      type: 'array',
      required: true,
      minRows: 1,
      label: L('المسافرين', 'Viajeros', 'Voyageurs'),
      labels: { singular: L('مسافر', 'Viajero', 'Voyageur'), plural: L('المسافرين', 'Viajeros', 'Voyageurs') },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'name', type: 'text', required: true, label: L('الاسم الكامل', 'Nombre completo', 'Nom complet') },
            { name: 'phone', type: 'text', required: true, label: L('التيليفون', 'Teléfono', 'Téléphone') },
          ],
        },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'contactEmail', type: 'email', label: L('الإيميل', 'Email', 'E-mail') },
        { name: 'departurePoint', type: 'relationship', relationTo: 'departure-points', label: L('نقطة الخروج', 'Punto de salida', 'Point de départ') },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'paymentMethod',
          type: 'select',
          defaultValue: 'later',
          label: L('طريقة الخلاص', 'Forma de pago', 'Moyen de paiement'),
          options: [
            { value: 'card', label: L('بطاقة (Redsys)', 'Tarjeta (Redsys)', 'Carte (Redsys)') },
            { value: 'bizum', label: 'Bizum' },
            { value: 'later', label: L('من بعد / كاش / تحويل', 'Más tarde / efectivo / transferencia', 'Plus tard / espèces / virement') },
          ],
        },
        { name: 'amountTotal', type: 'number', label: L('المجموع (€)', 'Total (€)', 'Total (€)') },
        { name: 'amountPaid', type: 'number', defaultValue: 0, label: L('شحال تخلص (€)', 'Pagado (€)', 'Payé (€)') },
      ],
    },
    { name: 'notes', type: 'textarea', label: L('ملاحظات الفريق', 'Notas internas', 'Notes internes') },
    {
      name: 'locale',
      type: 'select',
      defaultValue: 'ar',
      label: L('لغة الكليان', 'Idioma del cliente', 'Langue du client'),
      options: [
        { value: 'ar', label: 'العربية' },
        { value: 'es', label: 'Español' },
        { value: 'fr', label: 'Français' },
      ],
      admin: { position: 'sidebar' },
    },
    { name: 'seats', type: 'number', label: L('عدد البلايص', 'Plazas', 'Places'), admin: { readOnly: true, position: 'sidebar' } },
    { name: 'contactName', type: 'text', admin: { readOnly: true, position: 'sidebar' }, label: L('المسؤول على الحجز', 'Titular', 'Titulaire') },
    { name: 'contactPhone', type: 'text', admin: { readOnly: true, position: 'sidebar' }, label: L('تيليفون المسؤول', 'Teléfono titular', 'Téléphone titulaire') },
    { name: 'redsysOrder', type: 'text', index: true, admin: { readOnly: true, position: 'sidebar' } },
    { name: 'accessToken', type: 'text', admin: { hidden: true } },
  ],
}
