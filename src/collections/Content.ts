import type { CollectionConfig } from 'payload'
import { G, L } from '../lib/labels'

const pub = { read: () => true }

export const Testimonials: CollectionConfig = {
  slug: 'testimonials',
  labels: { singular: L('رأي', 'Opinión', 'Avis'), plural: L('آراء الناس', 'Opiniones', 'Avis') },
  admin: { useAsTitle: 'name', group: G.content },
  access: pub,
  fields: [
    { name: 'name', type: 'text', required: true, label: L('الاسم', 'Nombre', 'Nom') },
    { name: 'city', type: 'text', localized: true, label: L('المدينة / الرحلة', 'Ciudad / viaje', 'Ville / voyage') },
    { name: 'quote', type: 'textarea', required: true, localized: true, label: L('الرأي', 'Opinión', 'Avis') },
    { name: 'photo', type: 'upload', relationTo: 'media', label: L('صورة', 'Foto', 'Photo') },
  ],
}

export const Faqs: CollectionConfig = {
  slug: 'faqs',
  labels: { singular: L('سؤال', 'Pregunta', 'Question'), plural: L('أسئلة متكررة', 'Preguntas frecuentes', 'Questions fréquentes') },
  admin: { useAsTitle: 'question', group: G.content, defaultColumns: ['question', 'order'] },
  access: pub,
  defaultSort: 'order',
  fields: [
    { name: 'question', type: 'text', required: true, localized: true, label: L('السؤال', 'Pregunta', 'Question') },
    { name: 'answer', type: 'textarea', required: true, localized: true, label: L('الجواب', 'Respuesta', 'Réponse') },
    { name: 'order', type: 'number', defaultValue: 10, label: L('الترتيب', 'Orden', 'Ordre') },
  ],
}

export const Team: CollectionConfig = {
  slug: 'team',
  labels: { singular: L('عضو الفريق', 'Miembro del equipo', "Membre de l'équipe"), plural: L('الفريق', 'Equipo', 'Équipe') },
  admin: { useAsTitle: 'name', group: G.content },
  access: pub,
  defaultSort: 'order',
  fields: [
    { name: 'name', type: 'text', required: true, label: L('الاسم', 'Nombre', 'Nom') },
    { name: 'role', type: 'text', localized: true, label: L('الدور', 'Rol', 'Rôle') },
    { name: 'bio', type: 'textarea', localized: true, label: L('نبذة', 'Bio', 'Bio') },
    { name: 'photo', type: 'upload', relationTo: 'media', label: L('صورة', 'Foto', 'Photo') },
    { name: 'order', type: 'number', defaultValue: 10, label: L('الترتيب', 'Orden', 'Ordre') },
  ],
}

export const LEGAL_SLUGS = ['legal-notice', 'privacy', 'cookies', 'terms', 'refunds', 'insurance'] as const

export const LegalPages: CollectionConfig = {
  slug: 'legal-pages',
  labels: { singular: L('صفحة قانونية', 'Página legal', 'Page légale'), plural: L('الصفحات القانونية', 'Páginas legales', 'Pages légales') },
  admin: { useAsTitle: 'title', group: G.content },
  access: pub,
  fields: [
    {
      name: 'slug',
      type: 'select',
      required: true,
      unique: true,
      label: L('النوع', 'Tipo', 'Type'),
      options: [
        { value: 'legal-notice', label: L('الإشعار القانوني', 'Aviso legal', 'Mentions légales') },
        { value: 'privacy', label: L('الخصوصية', 'Privacidad', 'Confidentialité') },
        { value: 'cookies', label: L('الكوكيز', 'Cookies', 'Cookies') },
        { value: 'terms', label: L('شروط البيع', 'Condiciones de venta', 'Conditions de vente') },
        { value: 'refunds', label: L('الإرجاع والإلغاء', 'Cancelaciones y reembolsos', 'Annulations et remboursements') },
        { value: 'insurance', label: L('التأمين', 'Seguro', 'Assurance') },
      ],
    },
    { name: 'title', type: 'text', required: true, localized: true, label: L('العنوان', 'Título', 'Titre') },
    { name: 'content', type: 'richText', localized: true, label: L('المحتوى', 'Contenido', 'Contenu') },
  ],
}

// Ready for later: services (doctor, lawyer, rentals, paperwork). Hidden on the site until "servicesEnabled" is on in Settings.
export const Services: CollectionConfig = {
  slug: 'services',
  labels: { singular: L('خدمة', 'Servicio', 'Service'), plural: L('الخدمات (قريباً)', 'Servicios (próximamente)', 'Services (bientôt)') },
  admin: { useAsTitle: 'title', group: G.content },
  access: pub,
  fields: [
    { name: 'title', type: 'text', required: true, localized: true, label: L('العنوان', 'Título', 'Titre') },
    { name: 'summary', type: 'textarea', localized: true, label: L('وصف', 'Descripción', 'Description') },
    { name: 'icon', type: 'text', label: L('إيموجي', 'Emoji', 'Emoji'), admin: { placeholder: '🩺' } },
    { name: 'bookable', type: 'checkbox', defaultValue: false, label: L('فيها حجز مواعيد', 'Con cita previa', 'Sur rendez-vous') },
  ],
}
