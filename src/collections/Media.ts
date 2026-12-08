import type { CollectionConfig } from 'payload'

export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: { ar: 'صورة / فيديو', es: 'Foto / vídeo', fr: 'Photo / vidéo' }, plural: { ar: 'الصور والفيديوهات', es: 'Fotos y vídeos', fr: 'Photos et vidéos' } },
  admin: { group: { ar: 'المحتوى', es: 'Contenido', fr: 'Contenu' } },
  access: { read: () => true },
  fields: [
    { name: 'alt', type: 'text', localized: true, label: { ar: 'وصف قصير (للـ SEO)', es: 'Texto alternativo', fr: 'Texte alternatif' } },
    {
      name: 'showInGallery',
      type: 'checkbox',
      defaultValue: false,
      label: { ar: 'تبان في الكاليري', es: 'Mostrar en la galería', fr: 'Afficher dans la galerie' },
    },
    { name: 'caption', type: 'text', localized: true, label: { ar: 'تعليق', es: 'Pie de foto', fr: 'Légende' } },
  ],
  upload: {
    mimeTypes: ['image/*', 'video/mp4', 'video/webm', 'video/quicktime'],
    imageSizes: [
      { name: 'thumb', width: 480 },
      { name: 'card', width: 960 },
      { name: 'hero', width: 1920 },
    ],
    formatOptions: { format: 'webp', options: { quality: 80 } },
  },
}
