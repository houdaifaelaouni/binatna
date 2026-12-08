import type { CollectionConfig } from 'payload'

export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: { ar: 'مستخدم', es: 'Usuario', fr: 'Utilisateur' }, plural: { ar: 'المستخدمون', es: 'Usuarios', fr: 'Utilisateurs' } },
  admin: { useAsTitle: 'email', group: { ar: 'الإعدادات', es: 'Ajustes', fr: 'Réglages' } },
  auth: true,
  fields: [{ name: 'name', type: 'text', label: { ar: 'الاسم', es: 'Nombre', fr: 'Nom' } }],
}
