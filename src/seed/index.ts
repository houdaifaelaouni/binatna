/* Seed starter content. Run: npm run seed            (trips as drafts)
 *                           SEED_PUBLISH=1 npm run seed (demo trips visible, for local preview only) */
import { getPayload } from 'payload'
import config from '@payload-config'
import path from 'path'
import { fileURLToPath } from 'url'

const dirname = path.dirname(fileURLToPath(import.meta.url))
const publish = process.argv.includes('--publish') || process.env.SEED_PUBLISH === '1'
type Loc = 'ar' | 'es' | 'fr'

const payload = await getPayload({ config })
process.on('unhandledRejection', (e: any) => { console.error(JSON.stringify(e?.data ?? e?.message, null, 1)); process.exit(1) })

async function localized<T extends Record<string, unknown>>(collection: any, base: Record<string, unknown>, per: Record<Loc, T>) {
  const doc = await payload.create({ collection, data: { ...base, ...per.ar } as any, locale: 'ar' })
  for (const l of ['es', 'fr'] as Loc[]) await payload.update({ collection, id: doc.id, data: per[l] as any, locale: l })
  return doc
}

// Settings
await payload.updateGlobal({ slug: 'settings', locale: 'ar', data: { whatsapp: '+34664219269', instagram: 'https://instagram.com/binatna_bcn', tiktok: 'https://tiktok.com/@binatna_bcn', companyName: 'Tripcelona SL' } })

// Departure points
const existing = await payload.find({ collection: 'departure-points', limit: 1 })
let nord: any, mataro: any
if (existing.totalDocs === 0) {
  nord = await localized('departure-points', { address: "Carrer d'Alí Bei 80, 08013 Barcelona", mapsUrl: 'https://maps.google.com/?q=Estació+del+Nord+Barcelona' }, {
    ar: { name: 'Estació del Nord (برشلونة)' }, es: { name: 'Estació del Nord (Barcelona)' }, fr: { name: 'Estació del Nord (Barcelone)' },
  })
  mataro = await localized('departure-points', { address: 'Estació de Mataró', mapsUrl: 'https://maps.google.com/?q=Estació+de+Mataró' }, {
    ar: { name: 'ماطارو (المحطة)' }, es: { name: 'Mataró (estación)' }, fr: { name: 'Mataró (gare)' },
  })
} else {
  const all = await payload.find({ collection: 'departure-points', limit: 2 })
  ;[nord, mataro] = all.docs
}

// FAQs
if ((await payload.count({ collection: 'faqs' })).totalDocs === 0) {
  const faqs: Record<Loc, { question: string; answer: string }>[] = [
    {
      ar: { question: 'واش الماكلة داخلة فالثمن؟', answer: 'لا، الماكلة ماشي داخلة. تقدر تجيب معاك ولا تشري فالبلاصة. ديما كنقولو ليك فين كاين الماكلة الحلال.' },
      es: { question: '¿La comida está incluida?', answer: 'No, la comida no está incluida. Puedes traer la tuya o comprar allí. Siempre te indicamos dónde hay comida halal.' },
      fr: { question: 'Le repas est-il inclus ?', answer: "Non, le repas n'est pas inclus. Vous pouvez apporter le vôtre ou acheter sur place. On vous indique toujours où trouver du halal." },
    },
    {
      ar: { question: 'كيفاش نخلص؟', answer: 'بالبطاقة أونلاين، بـ Bizum، ولا تحجز دابا وتخلص من بعد: المسؤولة على التأكيد كتتاصل بيك وكتفاهم معاك.' },
      es: { question: '¿Cómo pago?', answer: 'Con tarjeta online, con Bizum, o reservando ahora y pagando después: nuestra responsable te llama para cerrarlo.' },
      fr: { question: 'Comment payer ?', answer: 'Par carte en ligne, par Bizum, ou réservez maintenant et payez plus tard : notre responsable vous appelle pour finaliser.' },
    },
    {
      ar: { question: 'واش خاصني الباسبور؟', answer: 'للرحلات برا إسبانيا (أندورا، فرنسا…) خاصك الباسبور ولا الـ DNI/NIE ساري، وإلا كنتي أجنبي شوف واش خاصك الفيزا.' },
      es: { question: '¿Necesito pasaporte?', answer: 'Para viajes fuera de España (Andorra, Francia…) necesitas pasaporte o DNI/NIE en vigor. Si eres extranjero, comprueba si necesitas visado.' },
      fr: { question: 'Faut-il un passeport ?', answer: "Pour les voyages hors d'Espagne (Andorre, France…) il faut un passeport ou DNI/NIE valide. Vérifiez si un visa est nécessaire." },
    },
    {
      ar: { question: 'واش نقدر نلغي الحجز؟', answer: 'إيه، شوف صفحة "الإلغاء والإرجاع" فالتحت ديال السيت، ولا سولنا فالواتساب.' },
      es: { question: '¿Puedo cancelar?', answer: 'Sí, consulta la página "Cancelaciones y reembolsos" al pie de la web o pregúntanos por WhatsApp.' },
      fr: { question: 'Puis-je annuler ?', answer: 'Oui, voir la page « Annulations et remboursements » en bas du site, ou demandez-nous sur WhatsApp.' },
    },
    {
      ar: { question: 'واش الرحلات للعائلات والدراري الصغار؟', answer: 'إيه، أغلب الرحلات مناسبة للعائلات. إلا عندك شي سؤال على الدراري الصغار، سولنا قبل ما تحجز.' },
      es: { question: '¿Son viajes para familias con niños?', answer: 'Sí, la mayoría son aptos para familias. Si tienes dudas sobre niños pequeños, pregúntanos antes de reservar.' },
      fr: { question: 'Les voyages conviennent-ils aux familles ?', answer: 'Oui, la plupart. Pour les tout-petits, demandez-nous avant de réserver.' },
    },
  ]
  let order = 10
  for (const f of faqs) await localized('faqs', { order: (order += 10) }, f)
}

// Legal pages (titles only: paste the real texts in the admin)
const legal: [string, Record<Loc, { title: string }>][] = [
  ['legal-notice', { ar: { title: 'الإشعار القانوني' }, es: { title: 'Aviso legal' }, fr: { title: 'Mentions légales' } }],
  ['privacy', { ar: { title: 'سياسة الخصوصية' }, es: { title: 'Política de privacidad' }, fr: { title: 'Politique de confidentialité' } }],
  ['cookies', { ar: { title: 'سياسة الكوكيز' }, es: { title: 'Política de cookies' }, fr: { title: 'Politique de cookies' } }],
  ['terms', { ar: { title: 'شروط البيع' }, es: { title: 'Condiciones generales de venta' }, fr: { title: 'Conditions générales de vente' } }],
  ['refunds', { ar: { title: 'الإلغاء والإرجاع' }, es: { title: 'Cancelaciones y reembolsos' }, fr: { title: 'Annulations et remboursements' } }],
  ['insurance', { ar: { title: 'التأمين' }, es: { title: 'Seguro de viaje' }, fr: { title: 'Assurance voyage' } }],
]
for (const [slug, t] of legal) {
  const has = await payload.find({ collection: 'legal-pages', where: { slug: { equals: slug } }, limit: 1 })
  if (!has.totalDocs) await localized('legal-pages', { slug }, t)
}

// Photos + example trips
async function upload(file: string, alt: string) {
  const found = await payload.find({ collection: 'media', where: { filename: { contains: file.replace(/\.jpg$/, '') } }, limit: 1 })
  if (found.docs[0]) return found.docs[0]
  return payload.create({ collection: 'media', data: { alt }, filePath: path.resolve(dirname, '../../public/photos', file) })
}
if ((await payload.count({ collection: 'trips' })).totalDocs === 0) {
  const p1 = await upload('grandvalira-pas-de-la-casa-grau-roig-3.jpg', 'Grandvalira')
  const p2 = await upload('pas-de-la-casa-hivern.jpg', 'Pas de la Casa')
  const p3 = await upload('andorra-la-vella-meritxell.jpg', 'Andorra la Vella')
  const p4 = await upload('grandvalira-pas-de-la-casa-grau-roig-2.jpg', 'Grandvalira')
  const in10 = (n: number) => new Date(Date.now() + n * 86400000).toISOString()
  const status = publish ? 'published' : 'draft'
  await localized(
    'trips',
    {
      slug: 'andorra-grandvalira', status, featured: true, startDate: in10(18), days: 1, abroad: true, price: 35, capacity: 55, maxPerBooking: 10,
      cover: p1.id, photos: [p2.id, p3.id, p4.id],
      pickups: [{ point: nord.id, time: '07:00' }, { point: mataro.id, time: '06:30' }],
      program: [
        { day: 1, time: '07:00', title: 'Sortie', detail: '' },
        { day: 1, time: '10:00', title: 'Grandvalira', detail: '' },
        { day: 1, time: '12:30', title: 'Andorra la Vella', detail: '' },
        { day: 1, time: '18:00', title: 'Retour', detail: '' },
      ],
    },
    {
      ar: {
        title: 'أندورا والثلج ديال Grandvalira', destination: 'أندورا',
        summary: 'نهار كامل فالجبال: ساعتين فالثلج ديال Grandvalira، ومن بعد التقدية والتسارية فأندورا لا فيا.',
        included: 'الكار ذهاب وإياب\nمرافق من بيناتنا كيهضر العربية\nالتأمين ديال الرحلة', notIncluded: 'الماكلة\nكرا ديال الزلاجات', bring: 'الباسبور ولا الـ DNI/NIE\nحوايج سخونين وصباط ديال الثلج\nماكلة للطريق',
        returnInfo: 'الوصول لبرشلونة حوالي 21:00',
      },
      es: {
        title: 'Andorra y la nieve de Grandvalira', destination: 'Andorra',
        summary: 'Un día en la montaña: dos horas en la nieve de Grandvalira y luego compras y paseo por Andorra la Vella.',
        included: 'Autocar ida y vuelta\nAcompañante de Binatna que habla árabe\nSeguro de viaje', notIncluded: 'Comida\nAlquiler de esquís', bring: 'Pasaporte o DNI/NIE\nRopa de abrigo y calzado para nieve\nComida para el camino',
        returnInfo: 'Llegada a Barcelona hacia las 21:00',
      },
      fr: {
        title: 'Andorre et la neige de Grandvalira', destination: 'Andorre',
        summary: 'Une journée en montagne : deux heures dans la neige de Grandvalira, puis shopping et balade à Andorra la Vella.',
        included: 'Autocar aller-retour\nAccompagnateur Binatna arabophone\nAssurance voyage', notIncluded: 'Repas\nLocation de skis', bring: 'Passeport ou DNI/NIE\nVêtements chauds et chaussures pour la neige\nDe quoi manger en route',
        returnInfo: 'Arrivée à Barcelone vers 21h00',
      },
    },
  )
  const t = await payload.find({ collection: 'trips', where: { slug: { equals: 'andorra-grandvalira' } }, limit: 1, depth: 0, locale: 'ar' })
  const prog = (titles: [string, string][], loc: Loc) =>
    payload.update({ collection: 'trips', id: t.docs[0].id, locale: loc, data: { program: (t.docs[0].program ?? []).map((s, i) => ({ ...s, title: titles[i][0], detail: titles[i][1] })) } })
  await prog([['الخروج من برشلونة', 'نتلاقاو فـ Estació del Nord ونخرجو فالكار للبيريني.'], ['Grandvalira', 'ساعتين فالثلج والمناظر ديال الجبل.'], ['أندورا لا فيا', 'وقت حر للتقدية والتسارية، مع مرشد إلا بغيتي.'], ['الرجوع', 'الخروج من أندورا والوصول لبرشلونة حوالي 21:00.']], 'ar')
  await prog([['Salida desde Barcelona', 'Encuentro en la Estació del Nord y salida hacia los Pirineos.'], ['Grandvalira', 'Dos horas en la nieve y paisajes de montaña.'], ['Andorra la Vella', 'Tiempo libre para compras y pasear, con guía opcional.'], ['Regreso', 'Salida de Andorra y llegada a Barcelona hacia las 21:00.']], 'es')
  await prog([['Départ de Barcelone', 'Rendez-vous à l’Estació del Nord, départ vers les Pyrénées.'], ['Grandvalira', 'Deux heures dans la neige et les paysages de montagne.'], ['Andorra la Vella', 'Temps libre pour le shopping, guide en option.'], ['Retour', 'Départ d’Andorre, arrivée à Barcelone vers 21h.']], 'fr')

  await localized(
    'trips',
    { slug: 'montserrat', status, featured: true, startDate: in10(30), days: 1, abroad: false, price: 29, capacity: 55, cover: p4.id, pickups: [{ point: nord.id, time: '08:30' }] },
    {
      ar: { title: 'مونسيرات: الجبل والمناظر', summary: 'نهار هادي فالجبل ديال مونسيرات، المشي والتصاور والجو ديال الكروب.', included: 'الكار ذهاب وإياب\nمرافق', notIncluded: 'الماكلة\nالتيليفيريك', bring: 'صباط مريح\nما' },
      es: { title: 'Montserrat: montaña y vistas', summary: 'Un día tranquilo en Montserrat: caminar, fotos y buen ambiente de grupo.', included: 'Autocar ida y vuelta\nAcompañante', notIncluded: 'Comida\nTeleférico', bring: 'Calzado cómodo\nAgua' },
      fr: { title: 'Montserrat : montagne et panoramas', summary: 'Une journée tranquille à Montserrat : marche, photos et bonne ambiance.', included: 'Autocar aller-retour\nAccompagnateur', notIncluded: 'Repas\nTéléphérique', bring: 'Chaussures confortables\nEau' },
    },
  )
}

// Settings "why us" default copy is in the code; leave empty so the editor can override later.
payload.logger.info(`Seed done (${publish ? 'trips published' : 'trips left as drafts'}).`)
process.exit(0)
