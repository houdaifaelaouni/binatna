import { getClient } from '@/lib/payload'
import { verifyNotification } from '@/lib/redsys'

// Redsys server-to-server notification (DS_MERCHANT_MERCHANTURL). The only place a booking becomes "paid" online.
export async function POST(req: Request) {
  const form = await req.formData()
  const params = String(form.get('Ds_MerchantParameters') ?? '')
  const signature = String(form.get('Ds_Signature') ?? '')
  const result = params && signature ? verifyNotification(params, signature) : null
  if (!result) return new Response('bad signature', { status: 400 })
  const payload = await getClient()
  const found = await payload.find({ collection: 'bookings', where: { redsysOrder: { equals: result.order } }, limit: 1, depth: 0, overrideAccess: true })
  const b = found.docs[0]
  if (!b) return new Response('unknown order', { status: 404 })
  if (result.authorised && b.status !== 'paid') {
    const paid = (b.amountPaid ?? 0) + result.amountCents / 100
    await payload.update({
      collection: 'bookings',
      id: b.id,
      data: { amountPaid: paid, status: paid >= (b.amountTotal ?? 0) ? 'paid' : 'confirmed' },
      overrideAccess: true,
    })
  }
  return new Response('OK')
}
