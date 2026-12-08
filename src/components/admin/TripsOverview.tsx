import type { ServerProps } from 'payload'
import React from 'react'
import { tripStats } from '../../lib/stats'

const T = {
  ar: { title: 'الرحلات الجايين', trip: 'الرحلة', date: 'التاريخ', seats: 'البلايص', paid: 'تخلص', remaining: 'باقي', toCall: 'خاص نتاصلو', excel: 'Excel', none: 'ما كاينة حتى رحلة جاية. زيد رحلة من "الرحلات".' },
  es: { title: 'Próximos viajes', trip: 'Viaje', date: 'Fecha', seats: 'Plazas', paid: 'Cobrado', remaining: 'Pendiente', toCall: 'Por llamar', excel: 'Excel', none: 'No hay viajes próximos. Crea uno en "Viajes".' },
  fr: { title: 'Prochains voyages', trip: 'Voyage', date: 'Date', seats: 'Places', paid: 'Encaissé', remaining: 'Reste', toCall: 'À appeler', excel: 'Excel', none: 'Aucun voyage à venir. Créez-en un dans "Voyages".' },
}

export async function TripsOverview(props: ServerProps) {
  const { payload, i18n } = props
  const lang = (i18n?.language as keyof typeof T) || 'ar'
  const t = T[lang] ?? T.ar
  const today = new Date(Date.now() - 86400000).toISOString()
  const trips = await payload.find({
    collection: 'trips',
    where: { startDate: { greater_than_equal: today } },
    sort: 'startDate',
    limit: 20,
    depth: 0,
    locale: ['ar', 'es', 'fr'].includes(lang) ? (lang as 'ar') : 'ar',
    overrideAccess: true,
  })
  const rows = await Promise.all(trips.docs.map(async (trip) => ({ trip, s: await tripStats(payload, trip.id) })))
  const cell: React.CSSProperties = { padding: '8px 10px', borderBottom: '1px solid var(--theme-elevation-100)', textAlign: 'start' }
  return (
    <div style={{ marginBottom: 32 }}>
      <h3 style={{ marginBottom: 12 }}>{t.title}</h3>
      {rows.length === 0 ? (
        <p>{t.none}</p>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                {[t.trip, t.date, t.seats, t.paid, t.remaining, t.toCall, ''].map((h, i) => (
                  <th key={i} style={{ ...cell, fontSize: 12, opacity: 0.7 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(({ trip, s }) => (
                <tr key={trip.id}>
                  <td style={cell}><a href={`/admin/collections/trips/${trip.id}`}>{trip.title}</a>{trip.status === 'draft' ? ' (draft)' : ''}</td>
                  <td style={cell}>{new Date(trip.startDate).toLocaleDateString('fr-FR', { timeZone: 'Europe/Madrid' })}</td>
                  <td style={cell}>{s.seats} / {trip.capacity}</td>
                  <td style={cell}>{s.paid} €</td>
                  <td style={cell}>{s.remaining} €</td>
                  <td style={cell}>{s.seatsToCall}</td>
                  <td style={cell}><a href={`/api/staff/export?trip=${trip.id}`}>{t.excel}</a></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
