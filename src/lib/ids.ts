import crypto from 'crypto'

const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export function makeReference(): string {
  const bytes = crypto.randomBytes(6)
  let s = ''
  for (const b of bytes) s += ALPHA[b % ALPHA.length]
  return `BN-${s}`
}
export const makeToken = () => crypto.randomBytes(16).toString('hex')
// Redsys order: 12 chars, first 4 digits.
export function makeRedsysOrder(): string {
  const n = String(Date.now() % 10000).padStart(4, '0')
  return n + crypto.randomBytes(4).toString('hex').slice(0, 8).toUpperCase()
}
