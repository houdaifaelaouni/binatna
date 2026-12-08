import type { CollectionConfig } from 'payload'
import { G, L } from '../lib/labels'

const lines = L('سطر لكل نقطة', 'Una línea por punto', 'Une ligne par point')

export const Trips: CollectionConfig = {
  slug: 'trips',
  labels: { singular: L('رحلة', 'Viaje', 'Voyage'), plural: G.trips },
  admin: {
    useAsTitle: 'title',
    group: G.trips,
    defaultColumns: ['title', 'startDate', 'price', 'capacity', 'status'],
  },
  access: {
    read: ({ req }) => (req.user ? true : { status: { not_equals: 'draft' } }),
  },
  defaultSort: 'startDate',
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: L('الأساسي', 'Lo básico', "L'essentiel"),
          fields: [
            { name: 'title', type: 'text', required: true, localized: true, label: L('العنوان', 'Título', 'Titre') },
            {
              name: 'slug',
              type: 'text',
              required: true,
              unique: true,
              index: true,
              label: L('الرابط (بالحروف اللاتينية، بلا فراغات)', 'URL (sin espacios)', 'URL (sans espaces)'),
              admin: { description: L('مثال: andorra-grandvalira', 'Ej.: andorra-grandvalira', 'Ex. : andorra-grandvalira') },
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'status',
                  type: 'select',
                  required: true,
                  defaultValue: 'draft',
                  label: L('الحالة', 'Estado', 'Statut'),
                  options: [
                    { value: 'draft', label: L('مسودة (مخبية)', 'Borrador (oculto)', 'Brouillon (caché)') },
                    { value: 'published', label: L('منشورة (الحجز مفتوح)', 'Publicado (reservas abiertas)', 'Publié (réservations ouvertes)') },
                    { value: 'closed', label: L('منشورة (الحجز مسدود)', 'Publicado (reservas cerradas)', 'Publié (réservations fermées)') },
                  ],
                },
                { name: 'featured', type: 'checkbox', label: L('تبان في الرئيسية', 'Destacar en portada', "Mettre en avant"), defaultValue: true },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'startDate', type: 'date', required: true, label: L('تاريخ الخروج', 'Fecha de salida', 'Date de départ'), admin: { date: { pickerAppearance: 'dayOnly', displayFormat: 'dd/MM/yyyy' } } },
                { name: 'days', type: 'number', required: true, defaultValue: 1, min: 1, label: L('عدد الأيام', 'Número de días', 'Nombre de jours') },
                { name: 'abroad', type: 'checkbox', defaultValue: false, label: L('برا إسبانيا', 'Fuera de España', "Hors d'Espagne") },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'price', type: 'number', required: true, min: 0, label: L('الثمن للشخص (€)', 'Precio por persona (€)', 'Prix par personne (€)') },
                { name: 'capacity', type: 'number', required: true, min: 1, defaultValue: 55, label: L('عدد البلايص', 'Plazas totales', 'Places totales') },
                { name: 'maxPerBooking', type: 'number', defaultValue: 10, min: 1, label: L('أقصى عدد فحجز واحد', 'Máx. por reserva', 'Max. par réservation') },
              ],
            },
            { name: 'destination', type: 'text', localized: true, label: L('الوجهة (مثال: أندورا)', 'Destino', 'Destination') },
            { name: 'summary', type: 'textarea', required: true, localized: true, label: L('وصف قصير', 'Resumen corto', 'Résumé court') },
            { name: 'description', type: 'richText', localized: true, label: L('الوصف الكامل', 'Descripción completa', 'Description complète') },
            { name: 'tripStats', type: 'ui', admin: { components: { Field: '/components/admin/TripStats#TripStats' } } },
          ],
        },
        {
          label: L('التصاور والفيديو', 'Fotos y vídeo', 'Photos et vidéo'),
          fields: [
            { name: 'cover', type: 'upload', relationTo: 'media', required: true, label: L('الصورة الرئيسية', 'Foto principal', 'Photo principale') },
            { name: 'photos', type: 'upload', relationTo: 'media', hasMany: true, label: L('تصاور أخرى', 'Más fotos', 'Autres photos') },
            { name: 'video', type: 'upload', relationTo: 'media', label: L('فيديو (mp4)', 'Vídeo (mp4)', 'Vidéo (mp4)') },
          ],
        },
        {
          label: L('البرنامج', 'Programa', 'Programme'),
          fields: [
            {
              name: 'program',
              type: 'array',
              label: L('البرنامج ساعة بساعة', 'Programa hora a hora', 'Programme heure par heure'),
              labels: { singular: L('مرحلة', 'Etapa', 'Étape'), plural: L('مراحل', 'Etapas', 'Étapes') },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'day', type: 'number', defaultValue: 1, min: 1, label: L('النهار', 'Día', 'Jour'), admin: { width: '20%' } },
                    { name: 'time', type: 'text', label: L('الساعة', 'Hora', 'Heure'), admin: { width: '20%', placeholder: '07:00' } },
                    { name: 'title', type: 'text', localized: true, label: L('العنوان', 'Título', 'Titre') },
                  ],
                },
                { name: 'detail', type: 'textarea', localized: true, label: L('التفاصيل', 'Detalle', 'Détail') },
              ],
            },
            {
              name: 'pickups',
              type: 'array',
              label: L('نقط الخروج', 'Puntos de salida', 'Points de départ'),
              labels: { singular: L('نقطة', 'Punto', 'Point'), plural: L('نقط', 'Puntos', 'Points') },
              minRows: 1,
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'point', type: 'relationship', relationTo: 'departure-points', required: true, label: L('النقطة', 'Punto', 'Point') },
                    { name: 'time', type: 'text', required: true, label: L('ساعة الخروج', 'Hora de salida', 'Heure de départ'), admin: { placeholder: '07:00' } },
                  ],
                },
              ],
            },
            { name: 'returnInfo', type: 'text', localized: true, label: L('الرجوع (مثال: حوالي 21:00 لبرشلونة)', 'Regreso', 'Retour') },
          ],
        },
        {
          label: L('شنو داخل', 'Qué incluye', 'Inclus'),
          fields: [
            { name: 'included', type: 'textarea', localized: true, label: L('شنو داخل في الثمن', 'Incluido en el precio', 'Inclus dans le prix'), admin: { description: lines } },
            { name: 'notIncluded', type: 'textarea', localized: true, label: L('شنو ماشي داخل', 'No incluido', 'Non inclus'), admin: { description: lines } },
            { name: 'bring', type: 'textarea', localized: true, label: L('شنو تجيب معاك', 'Qué llevar', 'À apporter'), admin: { description: lines } },
          ],
        },
        {
          label: 'SEO',
          fields: [
            { name: 'metaTitle', type: 'text', localized: true, label: L('عنوان جوجل', 'Título para Google', 'Titre pour Google') },
            { name: 'metaDescription', type: 'textarea', localized: true, label: L('وصف جوجل', 'Descripción para Google', 'Description pour Google') },
          ],
        },
      ],
    },
  ],
}
