'use client'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import React from 'react'

type Opt = { value: string; label: string }

export function TripFilters({ types, months, prices, labels }: { types: Opt[]; months: Opt[]; prices: Opt[]; labels: { month: string; maxPrice: string } }) {
  const router = useRouter()
  const pathname = usePathname()
  const sp = useSearchParams()
  const set = (k: string, v: string) => {
    const p = new URLSearchParams(sp.toString())
    if (v) p.set(k, v)
    else p.delete(k)
    router.replace(`${pathname}${p.toString() ? `?${p}` : ''}`, { scroll: false })
  }
  const type = sp.get('type') || ''
  return (
    <div className="mb-8 flex flex-col gap-4">
      <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">
        {types.map((t) => (
          <button
            key={t.value}
            onClick={() => set('type', t.value)}
            className={`shrink-0 rounded-full px-4 py-2 text-sm ring-1 ${type === t.value ? 'bg-ink text-paper ring-ink' : 'bg-white ring-line hover:ring-ink'}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3 sm:max-w-md">
        <label className="text-xs text-mute">
          {labels.month}
          <select className="input mt-1 !py-2" value={sp.get('month') || ''} onChange={(e) => set('month', e.target.value)}>
            {months.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
          </select>
        </label>
        <label className="text-xs text-mute">
          {labels.maxPrice}
          <select className="input mt-1 !py-2" value={sp.get('max') || ''} onChange={(e) => set('max', e.target.value)}>
            {prices.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
          </select>
        </label>
      </div>
    </div>
  )
}
