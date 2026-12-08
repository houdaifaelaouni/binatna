'use client'
import React, { useEffect, useState } from 'react'
import type { Locale } from '@/i18n/config'
import { getDict } from '@/i18n/dict'
import { submitRedsys } from './BookingWizard'
import { track } from './Consent'

export function PayButtons({ reference, token, locale, methods, label }: { reference: string; token: string; locale: Locale; methods: readonly ('card' | 'bizum')[]; label: string }) {
  const d = getDict(locale)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const pay = async (method: 'card' | 'bizum') => {
    setBusy(true)
    setErr('')
    const r = await fetch('/api/public/pay', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reference, token, method }) })
    const j = await r.json().catch(() => ({}))
    if (r.ok && j.redsys) return submitRedsys(j.redsys)
    setErr(j.error === 'full' ? d.book.errors.full : d.book.errors.generic)
    setBusy(false)
  }
  return (
    <div className="flex flex-col gap-3">
      <p className="font-semibold">{label}</p>
      <div className="flex gap-3">
        {methods.map((m) => (
          <button key={m} disabled={busy} className="btn btn-primary flex-1" onClick={() => pay(m)}>{m === 'card' ? d.book.card : d.book.bizum}</button>
        ))}
      </div>
      {err && <p className="text-sm text-red-700">{err}</p>}
    </div>
  )
}

export function PurchaseTracker({ value, id }: { value: number; id: string }) {
  useEffect(() => {
    const key = `tracked-${id}`
    if (sessionStorage.getItem(key)) return
    sessionStorage.setItem(key, '1')
    setTimeout(() => track('Purchase', value), 1500)
  }, [id, value])
  return null
}
