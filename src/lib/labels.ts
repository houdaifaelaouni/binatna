// Small helper so admin labels stay readable: L('الاسم', 'Nombre', 'Nom')
export const L = (ar: string, es: string, fr: string) => ({ ar, es, fr })
export const G = {
  trips: L('الرحلات', 'Viajes', 'Voyages'),
  bookings: L('الحجوزات', 'Reservas', 'Réservations'),
  content: L('المحتوى', 'Contenido', 'Contenu'),
  settings: L('الإعدادات', 'Ajustes', 'Réglages'),
}
