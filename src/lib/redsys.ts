import crypto from 'crypto'

// Redsys TPV Virtual, redirection integration (HMAC_SHA256_V1).
// Env: REDSYS_MERCHANT_CODE, REDSYS_TERMINAL (default 1), REDSYS_SECRET (base64 key from the bank), REDSYS_ENV=test|live
export const redsysConfigured = () => Boolean(process.env.REDSYS_MERCHANT_CODE && process.env.REDSYS_SECRET)

export const redsysUrl = () =>
  process.env.REDSYS_ENV === 'live' ? 'https://sis.redsys.es/sis/realizarPago' : 'https://sis-t.redsys.es:25443/sis/realizarPago'

function orderKey(order: string): Buffer {
  const key = Buffer.from(process.env.REDSYS_SECRET || '', 'base64')
  const iv = Buffer.alloc(8, 0)
  const cipher = crypto.createCipheriv('des-ede3-cbc', key, iv)
  cipher.setAutoPadding(false)
  const buf = Buffer.from(order, 'utf8')
  const padded = Buffer.concat([buf, Buffer.alloc((8 - (buf.length % 8)) % 8, 0)])
  return Buffer.concat([cipher.update(padded), cipher.final()])
}

export function sign(order: string, merchantParams: string): string {
  return crypto.createHmac('sha256', orderKey(order)).update(merchantParams).digest('base64')
}

const LANG: Record<string, string> = { es: '001', fr: '004', ar: '001' }

export function buildRedsysForm(opts: {
  order: string
  amountCents: number
  method: 'card' | 'bizum'
  locale: string
  notifyUrl: string
  okUrl: string
  koUrl: string
  description: string
}) {
  const params: Record<string, string> = {
    DS_MERCHANT_AMOUNT: String(opts.amountCents),
    DS_MERCHANT_ORDER: opts.order,
    DS_MERCHANT_MERCHANTCODE: process.env.REDSYS_MERCHANT_CODE || '',
    DS_MERCHANT_CURRENCY: '978',
    DS_MERCHANT_TRANSACTIONTYPE: '0',
    DS_MERCHANT_TERMINAL: process.env.REDSYS_TERMINAL || '1',
    DS_MERCHANT_MERCHANTURL: opts.notifyUrl,
    DS_MERCHANT_URLOK: opts.okUrl,
    DS_MERCHANT_URLKO: opts.koUrl,
    DS_MERCHANT_CONSUMERLANGUAGE: LANG[opts.locale] || '001',
    DS_MERCHANT_PRODUCTDESCRIPTION: opts.description.slice(0, 125),
    DS_MERCHANT_MERCHANTNAME: 'Binatna',
  }
  if (opts.method === 'bizum') params.DS_MERCHANT_PAYMETHODS = 'z'
  const merchantParams = Buffer.from(JSON.stringify(params)).toString('base64')
  return {
    url: redsysUrl(),
    fields: {
      Ds_SignatureVersion: 'HMAC_SHA256_V1',
      Ds_MerchantParameters: merchantParams,
      Ds_Signature: sign(opts.order, merchantParams),
    },
  }
}

const norm = (s: string) => s.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

/** Verifies a Redsys notification. Returns decoded params when the signature is valid. */
export function verifyNotification(merchantParams: string, signature: string) {
  const json = Buffer.from(merchantParams.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8')
  const p = JSON.parse(json) as Record<string, string>
  const order = p.Ds_Order || p.DS_ORDER
  if (!order) return null
  const expected = norm(sign(order, merchantParams))
  const got = norm(signature)
  if (expected.length !== got.length || !crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(got))) return null
  const code = parseInt(p.Ds_Response ?? p.DS_RESPONSE ?? '9999', 10)
  return { order, authorised: code >= 0 && code <= 99, amountCents: parseInt(p.Ds_Amount ?? '0', 10), raw: p }
}
