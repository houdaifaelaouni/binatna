'use client'
import React, { useState } from 'react'
import { getDict } from '@/i18n/dict'
import type { Locale } from '@/i18n/config'
import { track } from './Consent'

export function WaitlistForm({ tripId, locale }: { tripId: number; locale: Locale }) {
  const dict = getDict(locale)
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')
  const [f, setF] = useState({ name: '', phone: '', email: '', seats: 1, website: '' })
  if (state === 'done') return <p className="rounded-xl bg-pine/10 p-4 text-sm text-pine">{dict.waitlist.done}</p>
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={async (e) => {
        e.preventDefault()
        setState('sending')
        const r = await fetch('/api/public/waitlist', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...f, tripId, locale }) })
        if (r.ok) track('Lead')
        setState(r.ok ? 'done' : 'error')
      }}
    >
      <input className="input" required placeholder={dict.book.name} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoComplete="name" />
      <input className="input" required type="tel" dir="ltr" placeholder={dict.book.phone} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} autoComplete="tel" />
      <input className="input" type="email" dir="ltr" placeholder={dict.book.email} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} autoComplete="email" />
      <select className="input" value={f.seats} onChange={(e) => setF({ ...f, seats: Number(e.target.value) })}>
        {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n} {n === 1 ? dict.book.person : dict.book.persons}</option>)}
      </select>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" value={f.website} onChange={(e) => setF({ ...f, website: e.target.value })} />
      {state === 'error' && <p className="text-sm text-red-700">{dict.book.errors.generic}</p>}
      <button className="btn btn-primary" disabled={state === 'sending'}>{state === 'sending' ? dict.book.sending : dict.waitlist.submit}</button>
    </form>
  )
}
