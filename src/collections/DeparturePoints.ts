import type { CollectionConfig } from 'payload'
import { G, L } from '../lib/labels'

export const DeparturePoints: CollectionConfig = {
  slug: 'departure-points',
  labels: { singular: L('نقطة الخروج', 'Punto de salida', 'Point de départ'), plural: L('نقط الخروج', 'Puntos de salida', 'Points de départ') },
  admin: { useAsTitle: 'name', group: G.trips },
  access: { read: () => true },
  fields: [
    { name: 'name', type: 'text', required: true, localized: true, label: L('الاسم', 'Nombre', 'Nom') },
    { name: 'address', type: 'text', label: L('العنوان', 'Dirección', 'Adresse') },
    { name: 'mapsUrl', type: 'text', label: L('رابط Google Maps', 'Enlace Google Maps', 'Lien Google Maps') },
  ],
}
