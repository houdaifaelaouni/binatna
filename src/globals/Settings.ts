import type { GlobalConfig } from 'payload'
import { G, L } from '../lib/labels'

export const Settings: GlobalConfig = {
  slug: 'settings',
  label: L('إعدادات السيت', 'Ajustes del sitio', 'Réglages du site'),
  admin: { group: G.settings },
  access: { read: () => true },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: L('الرئيسية', 'Portada', 'Accueil'),
          fields: [
            { name: 'heroTitle', type: 'text', localized: true, label: L('الجملة القوية', 'Frase principal', 'Phrase principale') },
            { name: 'heroSubtitle', type: 'textarea', localized: true, label: L('جملة تحتها', 'Subtítulo', 'Sous-titre') },
            { name: 'heroVideo', type: 'upload', relationTo: 'media', label: L('فيديو قصير (mp4، بلا صوت)', 'Vídeo corto (mp4, sin sonido)', 'Courte vidéo (mp4, sans son)') },
            { name: 'heroImage', type: 'upload', relationTo: 'media', label: L('صورة (تبان قبل الفيديو)', 'Imagen (antes del vídeo)', 'Image (avant la vidéo)') },
            {
              name: 'whyUs',
              type: 'array',
              label: L('علاش بيناتنا', 'Por qué Binatna', 'Pourquoi Binatna'),
              labels: { singular: L('سبب', 'Motivo', 'Raison'), plural: L('أسباب', 'Motivos', 'Raisons') },
              maxRows: 6,
              fields: [
                { name: 'icon', type: 'text', label: 'Emoji', admin: { placeholder: '🤝' } },
                { name: 'title', type: 'text', required: true, localized: true, label: L('العنوان', 'Título', 'Titre') },
                { name: 'text', type: 'textarea', localized: true, label: L('النص', 'Texto', 'Texte') },
              ],
            },
          ],
        },
        {
          label: L('شكون حنا', 'Quiénes somos', 'Qui sommes-nous'),
          fields: [
            { name: 'aboutTitle', type: 'text', localized: true, label: L('العنوان', 'Título', 'Titre') },
            { name: 'aboutStory', type: 'richText', localized: true, label: L('القصة', 'Nuestra historia', 'Notre histoire') },
            { name: 'aboutImage', type: 'upload', relationTo: 'media', label: L('صورة', 'Foto', 'Photo') },
          ],
        },
        {
          label: L('التواصل', 'Contacto', 'Contact'),
          fields: [
            { name: 'whatsapp', type: 'text', defaultValue: '+34664219269', label: L('واتساب (بالأرقام)', 'WhatsApp', 'WhatsApp') },
            { name: 'email', type: 'email', label: L('إيميل', 'Email', 'E-mail') },
            { name: 'instagram', type: 'text', defaultValue: 'https://instagram.com/binatna_bcn', label: 'Instagram' },
            { name: 'tiktok', type: 'text', defaultValue: 'https://tiktok.com/@binatna_bcn', label: 'TikTok' },
            { name: 'facebook', type: 'text', label: 'Facebook' },
          ],
        },
        {
          label: L('الشركة والقانون', 'Empresa y legal', 'Société et mentions'),
          fields: [
            { name: 'companyName', type: 'text', defaultValue: 'Tripcelona SL', label: L('اسم الشركة', 'Razón social', 'Raison sociale') },
            { name: 'cif', type: 'text', label: 'CIF' },
            { name: 'address', type: 'text', label: L('العنوان', 'Domicilio social', 'Adresse') },
          ],
        },
        {
          label: L('الخلاص والتتبع', 'Pagos y analítica', 'Paiement et suivi'),
          fields: [
            { name: 'payLaterEnabled', type: 'checkbox', defaultValue: true, label: L('نخليو "حجز بلا خلاص دابا"', 'Permitir "reservar sin pagar ahora"', 'Autoriser "réserver sans payer"') },
            { name: 'cardEnabled', type: 'checkbox', defaultValue: true, label: L('الخلاص بالبطاقة (خاص Redsys يكون مركب)', 'Pago con tarjeta (requiere Redsys)', 'Carte (Redsys requis)') },
            { name: 'bizumEnabled', type: 'checkbox', defaultValue: false, label: L('Bizum (إلا البنكة فعلاتو)', 'Bizum (si el banco lo activó)', 'Bizum (si activé par la banque)') },
            { name: 'servicesEnabled', type: 'checkbox', defaultValue: false, label: L('نبينو صفحة الخدمات', 'Mostrar la página de servicios', 'Afficher les services') },
            { name: 'metaPixelId', type: 'text', label: 'Meta Pixel ID' },
            { name: 'tiktokPixelId', type: 'text', label: 'TikTok Pixel ID' },
            { name: 'gaId', type: 'text', label: 'Google Analytics ID (G-XXXX)' },
          ],
        },
      ],
    },
  ],
}
