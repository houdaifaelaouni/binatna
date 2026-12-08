'use client'
import { useRouter } from 'next/navigation'
import React, { useState } from 'react'
import type { Locale } from '@/i18n/config'
import { getDict } from '@/i18n/dict'
import { fmtPrice } from '@/lib/format'
import { track } from './Consent'

type Trip = { id: number; title: string; price: number; maxSeats: number; pickups: { id: number; name: string; address: string; time: string }[] }
type Method = 'card' | 'bizum' | 'later'
type RedsysForm = { url: string; fields: Record<string, string> }

export function submitRedsys(form: RedsysForm) {
  const f = document.createElement('form')
  f.method = 'POST'
  f.action = form.url
  for (const [k, v] of Object.entries(form.fields)) {
    const i = document.createElement('input')
    i.type = 'hidden'
    i.name = k
    i.value = v
    f.appendChild(i)
  }
  document.body.appendChild(f)
  f.submit()
}

const phoneOk = (p: string) => /^\+?[\d\s().-]{8,20}$/.test(p.trim())
const emailOk = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim())

export function BookingWizard({ locale, trip, methods, legal }: { locale: Locale; trip: Trip; methods: readonly Method[]; legal: { terms: string; privacy: string } }) {
  const d = getDict(locale)
  const router = useRouter()
  const [step, setStep] = useState(0)
  const [count, setCount] = useState(1)
  const [people, setPeople] = useState([{ name: '', phone: '' }])
  const [email, setEmail] = useState('')
  const [pickup, setPickup] = useState(trip.pickups[0]?.id)
  const [method, setMethod] = useState<Method>(methods[0] ?? 'later')
  const [agree, setAgree] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [sending, setSending] = useState(false)
  const [fail, setFail] = useState('')
  const total = trip.price * count

  const setCountAndPeople = (n: number) => {
    setCount(n)
    setPeople((p) => Array.from({ length: n }, (_, i) => p[i] ?? { name: '', phone: '' }))
  }

  const validate = () => {
    const e: Record<string, string> = {}
    if (step === 1) {
      people.forEach((p, i) => {
        if (p.name.trim().length < 2) e[`n${i}`] = d.book.errors.required
        if (!phoneOk(p.phone)) e[`p${i}`] = p.phone ? d.book.errors.phone : d.book.errors.required
      })
      if (email && !emailOk(email)) e.email = d.book.errors.email
    }
    if (step === 3 && !agree) e.agree = d.book.errors.agree
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const next = () => {
    if (!validate()) return
    if (step === 0) track('InitiateCheckout', total)
    setStep((s) => s + 1)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const submit = async () => {
    if (!validate()) return
    setSending(true)
    setFail('')
    try {
      const r = await fetch('/api/public/book', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tripId: trip.id, travellers: people, email, pickupId: pickup, method, locale, agree }),
      })
      const j = await r.json()
      if (!r.ok) {
        setFail(j.error === 'full' ? d.book.errors.full : d.book.errors.generic)
        setSending(false)
        return
      }
      if (j.redsys) {
        submitRedsys(j.redsys)
        return
      }
      track('Lead', total)
      router.push(`/${locale}/booking/${j.reference}?k=${j.token}`)
    } catch {
      setFail(d.book.errors.generic)
      setSending(false)
    }
  }

  const Err = ({ k }: { k: string }) => (errors[k] ? <p className="mt-1 text-xs text-red-700">{errors[k]}</p> : null)

  return (
    <div>
      <ol className="mb-8 grid grid-cols-4 gap-2 text-center text-[11px]">
        {d.book.steps.map((s, i) => (
          <li key={s} className={i <= step ? 'text-ink' : 'text-mute'}>
            <div className={`mb-1.5 h-1 rounded-full ${i <= step ? 'bg-pine' : 'bg-line'}`} />
            {s}
          </li>
        ))}
      </ol>

      {step === 0 && (
        <section>
          <h2 className="mb-5 text-2xl font-bold">{d.book.howMany}</h2>
          <div className="flex items-center justify-between rounded-2xl bg-white p-4 ring-1 ring-line">
            <button type="button" aria-label="-" className="h-12 w-12 rounded-full ring-1 ring-line text-2xl disabled:opacity-30" disabled={count <= 1} onClick={() => setCountAndPeople(count - 1)}>−</button>
            <p className="text-center"><span className="block text-4xl font-bold tabular-nums">{count}</span><span className="text-sm text-mute">{count === 1 ? d.book.person : d.book.persons}</span></p>
            <button type="button" aria-label="+" className="h-12 w-12 rounded-full ring-1 ring-line text-2xl disabled:opacity-30" disabled={count >= trip.maxSeats} onClick={() => setCountAndPeople(count + 1)}>+</button>
          </div>
        </section>
      )}

      {step === 1 && (
        <section className="flex flex-col gap-5">
          {people.map((p, i) => (
            <fieldset key={i} className="rounded-2xl bg-white p-4 ring-1 ring-line">
              <legend className="px-1 text-sm font-semibold">{d.book.traveller(i + 1)}</legend>
              <label className="mt-2 block text-sm">
                {d.book.name}
                <input className="input mt-1" value={p.name} autoComplete={i === 0 ? 'name' : 'off'} onChange={(e) => setPeople(people.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
                <Err k={`n${i}`} />
              </label>
              <label className="mt-3 block text-sm">
                {d.book.phone}
                <input className="input mt-1" type="tel" dir="ltr" placeholder="+34 6xx xxx xxx" value={p.phone} autoComplete={i === 0 ? 'tel' : 'off'} onChange={(e) => setPeople(people.map((x, j) => (j === i ? { ...x, phone: e.target.value } : x)))} />
                <Err k={`p${i}`} />
              </label>
              {i === 0 && (
                <label className="mt-3 block text-sm">
                  {d.book.email}
                  <input className="input mt-1" type="email" dir="ltr" value={email} autoComplete="email" onChange={(e) => setEmail(e.target.value)} />
                  <Err k="email" />
                </label>
              )}
            </fieldset>
          ))}
        </section>
      )}

      {step === 2 && (
        <section>
          <h2 className="mb-5 text-2xl font-bold">{d.book.pickup}</h2>
          <div className="flex flex-col gap-3">
            {trip.pickups.map((p) => (
              <label key={p.id} className={`flex cursor-pointer items-center gap-4 rounded-2xl bg-white p-4 ring-1 ${pickup === p.id ? 'ring-2 ring-pine' : 'ring-line'}`}>
                <input type="radio" name="pickup" className="accent-pine" checked={pickup === p.id} onChange={() => setPickup(p.id)} />
                <span className="flex-1"><span className="block font-semibold">{p.name}</span>{p.address && <span className="text-sm text-mute">{p.address}</span>}</span>
                <span className="font-semibold tabular-nums" dir="ltr">{p.time}</span>
              </label>
            ))}
          </div>
        </section>
      )}

      {step === 3 && (
        <section>
          <h2 className="mb-5 text-2xl font-bold">{d.book.pay}</h2>
          <div className="flex flex-col gap-3">
            {methods.map((m) => (
              <label key={m} className={`flex cursor-pointer items-center gap-4 rounded-2xl bg-white p-4 ring-1 ${method === m ? 'ring-2 ring-pine' : 'ring-line'}`}>
                <input type="radio" name="method" className="accent-pine" checked={method === m} onChange={() => setMethod(m)} />
                <span>
                  <span className="block font-semibold">{m === 'card' ? d.book.card : m === 'bizum' ? d.book.bizum : d.book.later}</span>
                  <span className="text-sm text-mute">{m === 'card' ? d.book.cardHint : m === 'bizum' ? d.book.bizumHint : d.book.laterHint}</span>
                </span>
              </label>
            ))}
          </div>
          <div className="mt-6 rounded-2xl bg-white p-4 text-sm ring-1 ring-line">
            <div className="flex justify-between"><span>{trip.title}</span></div>
            <div className="mt-2 flex justify-between text-mute"><span>{count} × {fmtPrice(trip.price, locale)}</span><span>{trip.pickups.find((p) => p.id === pickup)?.name}</span></div>
            <div className="mt-3 flex justify-between border-t border-line pt-3 text-lg font-bold"><span>{d.book.total}</span><span>{fmtPrice(total, locale)}</span></div>
          </div>
          <label className="mt-5 flex items-start gap-3 text-sm">
            <input type="checkbox" className="mt-1 accent-pine" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
            <span>
              {d.book.agree} (<a href={legal.terms} target="_blank" className="underline">1</a>, <a href={legal.privacy} target="_blank" className="underline">2</a>)
            </span>
          </label>
          <Err k="agree" />
        </section>
      )}

      {fail && <p className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-800">{fail}</p>}

      <div className="mt-8 flex items-center justify-between gap-3">
        {step > 0 ? <button type="button" className="btn btn-ghost" onClick={() => setStep(step - 1)}>{d.book.back}</button> : <span />}
        <div className="flex items-center gap-4">
          <span className="text-sm text-mute">{d.book.total}: <b className="text-ink">{fmtPrice(total, locale)}</b></span>
          {step < 3 ? (
            <button type="button" className="btn btn-primary" onClick={next}>{d.book.next}</button>
          ) : (
            <button type="button" className="btn btn-primary" disabled={sending} onClick={submit}>
              {sending ? d.book.sending : method === 'later' ? d.book.confirm : d.book.payNow}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
