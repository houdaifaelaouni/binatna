'use client'
import { useDocumentInfo, useTranslation } from '@payloadcms/ui'
import React, { useEffect, useState } from 'react'

type S = { capacity: number; seats: number; seatsPaid: number; seatsToCall: number; expected: number; paid: number; remaining: number; waitlist: number; bookings: number }

const T = {
  ar: { title: 'الأرقام ديال هاد الرحلة', seats: 'بلايص محجوزين', left: 'باقين', paid: 'تخلص', remaining: 'باقي للخلاص', toCall: 'بلايص خاص نتاصلو', waitlist: 'فلائحة الانتظار', export: 'تحميل اللائحة (Excel)', bookings: 'شوف الحجوزات' },
  es: { title: 'Cifras de este viaje', seats: 'Plazas reservadas', left: 'Libres', paid: 'Cobrado', remaining: 'Pendiente', toCall: 'Plazas por llamar', waitlist: 'En lista de espera', export: 'Descargar lista (Excel)', bookings: 'Ver reservas' },
  fr: { title: 'Chiffres du voyage', seats: 'Places réservées', left: 'Libres', paid: 'Encaissé', remaining: 'Reste à encaisser', toCall: 'Places à appeler', waitlist: "En liste d'attente", export: 'Télécharger la liste (Excel)', bookings: 'Voir les réservations' },
}

export const TripStats: React.FC = () => {
  const { id } = useDocumentInfo()
  const { i18n } = useTranslation()
  const t = T[(i18n.language as keyof typeof T) ?? 'ar'] ?? T.ar
  const [s, setS] = useState<S | null>(null)
  useEffect(() => {
    if (!id) return
    fetch(`/api/staff/stats?trip=${id}`, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then(setS)
      .catch(() => setS(null))
  }, [id])
  if (!id || !s) return null
  const box: React.CSSProperties = { padding: '12px 16px', border: '1px solid var(--theme-elevation-150)', borderRadius: 8, minWidth: 130 }
  const items: [string, string][] = [
    [t.seats, `${s.seats} / ${s.capacity}`],
    [t.left, String(Math.max(0, s.capacity - s.seats))],
    [t.paid, `${s.paid} €`],
    [t.remaining, `${s.remaining} €`],
    [t.toCall, String(s.seatsToCall)],
    [t.waitlist, String(s.waitlist)],
  ]
  return (
    <div style={{ margin: '0 0 24px' }}>
      <h4 style={{ margin: '0 0 12px' }}>{t.title}</h4>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
        {items.map(([k, v]) => (
          <div key={k} style={box}>
            <div style={{ fontSize: 12, opacity: 0.7 }}>{k}</div>
            <div style={{ fontSize: 20, fontWeight: 700 }}>{v}</div>
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 12, marginTop: 12 }}>
        <a className="btn btn--style-primary btn--size-small" href={`/api/staff/export?trip=${id}`}>{t.export}</a>
        <a className="btn btn--style-secondary btn--size-small" href={`/admin/collections/bookings?where[trip][equals]=${id}`}>{t.bookings}</a>
      </div>
    </div>
  )
}
