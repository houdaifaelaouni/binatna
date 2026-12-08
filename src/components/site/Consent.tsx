'use client'
import Link from 'next/link'
import Script from 'next/script'
import React, { useEffect, useState } from 'react'
import type { Locale } from '@/i18n/config'

type Ids = { meta?: string | null; tiktok?: string | null; ga?: string | null }

export function Consent({ locale, text, ids }: { locale: Locale; text: { text: string; accept: string; reject: string; more: string }; ids: Ids }) {
  const [state, setState] = useState<'unknown' | 'yes' | 'no'>('unknown')
  const hasAny = !!(ids.meta || ids.tiktok || ids.ga)
  useEffect(() => {
    const v = localStorage.getItem('binatna-consent')
    setState(v === 'yes' ? 'yes' : v === 'no' ? 'no' : 'unknown')
  }, [])
  const choose = (v: 'yes' | 'no') => {
    localStorage.setItem('binatna-consent', v)
    setState(v)
  }
  return (
    <>
      {state === 'yes' && ids.ga && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${ids.ga}`} strategy="afterInteractive" />
          <Script id="ga" strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${ids.ga}');`}</Script>
        </>
      )}
      {state === 'yes' && ids.meta && (
        <Script id="meta-pixel" strategy="afterInteractive">{`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${ids.meta}');fbq('track','PageView');`}</Script>
      )}
      {state === 'yes' && ids.tiktok && (
        <Script id="tiktok-pixel" strategy="afterInteractive">{`!function(w,d,t){w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie"],ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.instance=function(t){for(var e=ttq._i[t]||[],n=0;n<ttq.methods.length;n++)ttq.setAndDefer(e,ttq.methods[n]);return e},ttq.load=function(e,n){var i="https://analytics.tiktok.com/i18n/pixel/events.js";ttq._i=ttq._i||{},ttq._i[e]=[],ttq._i[e]._u=i,ttq._t=ttq._t||{},ttq._t[e]=+new Date,ttq._o=ttq._o||{},ttq._o[e]=n||{};var o=document.createElement("script");o.type="text/javascript",o.async=!0,o.src=i+"?sdkid="+e+"&lib="+t;var a=document.getElementsByTagName("script")[0];a.parentNode.insertBefore(o,a)};ttq.load('${ids.tiktok}');ttq.page();}(window,document,'ttq');`}</Script>
      )}
      {hasAny && state === 'unknown' && (
        <div className="fixed inset-x-3 bottom-24 z-50 mx-auto max-w-xl rounded-2xl border border-line bg-white p-4 text-sm shadow-xl md:bottom-6">
          <p>
            {text.text}{' '}
            <Link href={`/${locale}/legal/cookies`} className="underline">{text.more}</Link>
          </p>
          <div className="mt-3 flex gap-2">
            <button className="btn btn-primary !py-2" onClick={() => choose('yes')}>{text.accept}</button>
            <button className="btn btn-ghost !py-2" onClick={() => choose('no')}>{text.reject}</button>
          </div>
        </div>
      )}
    </>
  )
}

/** Fire a conversion event on all pixels that are loaded. */
export function track(event: 'Lead' | 'InitiateCheckout' | 'Purchase', value?: number) {
  const w = window as unknown as { fbq?: (...a: unknown[]) => void; ttq?: { track: (...a: unknown[]) => void }; gtag?: (...a: unknown[]) => void }
  const data = value ? { value, currency: 'EUR' } : {}
  w.fbq?.('track', event, data)
  w.ttq?.track(event === 'Purchase' ? 'CompletePayment' : event === 'Lead' ? 'SubmitForm' : 'InitiateCheckout', data)
  w.gtag?.('event', event === 'Purchase' ? 'purchase' : event === 'Lead' ? 'generate_lead' : 'begin_checkout', data)
}
