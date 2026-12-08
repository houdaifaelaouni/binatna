import type { CollectionConfig } from 'payload'
import { G, L } from '../lib/labels'

export const Waitlist: CollectionConfig = {
  slug: 'waitlist',
  labels: { singular: L('لائحة الانتظار', 'Lista de espera', "Liste d'attente"), plural: L('لائحة الانتظار', 'Lista de espera', "Liste d'attente") },
  admin: { useAsTitle: 'name', group: G.bookings, defaultColumns: ['name', 'phone', 'trip', 'seats', 'contacted', 'createdAt'] },
  access: { read: ({ req }) => !!req.user, create: ({ req }) => !!req.user, update: ({ req }) => !!req.user, delete: ({ req }) => !!req.user },
  fields: [
    { name: 'trip', type: 'relationship', relationTo: 'trips', required: true, label: L('الرحلة', 'Viaje', 'Voyage') },
    { type: 'row', fields: [
      { name: 'name', type: 'text', required: true, label: L('الاسم', 'Nombre', 'Nom') },
      { name: 'phone', type: 'text', required: true, label: L('التيليفون', 'Teléfono', 'Téléphone') },
      { name: 'seats', type: 'number', defaultValue: 1, min: 1, label: L('عدد البلايص', 'Plazas', 'Places') },
    ] },
    { name: 'email', type: 'email', label: L('الإيميل', 'Email', 'E-mail') },
    { name: 'locale', type: 'text', admin: { readOnly: true } },
    { name: 'contacted', type: 'checkbox', defaultValue: false, label: L('تاصلنا بيه', 'Contactado', 'Contacté') },
  ],
}
