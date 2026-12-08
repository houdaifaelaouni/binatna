import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { vercelBlobStorage } from '@payloadcms/storage-vercel-blob'
import { ar } from '@payloadcms/translations/languages/ar'
import { es } from '@payloadcms/translations/languages/es'
import { fr } from '@payloadcms/translations/languages/fr'
import { en } from '@payloadcms/translations/languages/en'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { Trips } from './collections/Trips'
import { DeparturePoints } from './collections/DeparturePoints'
import { Bookings } from './collections/Bookings'
import { Waitlist } from './collections/Waitlist'
import { Faqs, LegalPages, Services, Team, Testimonials } from './collections/Content'
import { Settings } from './globals/Settings'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: { baseDir: path.resolve(dirname) },
    meta: { titleSuffix: ' · Binatna' },
    components: { beforeDashboard: ['/components/admin/TripsOverview#TripsOverview'] },
  },
  i18n: { supportedLanguages: { ar, es, fr, en }, fallbackLanguage: 'ar' },
  localization: {
    locales: [
      { code: 'ar', label: 'العربية', rtl: true },
      { code: 'es', label: 'Español' },
      { code: 'fr', label: 'Français' },
    ],
    defaultLocale: 'ar',
    fallback: true,
  },
  collections: [Trips, Bookings, Waitlist, DeparturePoints, Media, Testimonials, Faqs, Team, LegalPages, Services, Users],
  globals: [Settings],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
  db: postgresAdapter({
    pool: { connectionString: process.env.DATABASE_URL || '' },
    push: process.env.NODE_ENV !== 'production' && process.env.PAYLOAD_PUSH !== 'false',
  }),
  sharp,
  plugins: [
    vercelBlobStorage({
      enabled: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
      collections: { media: true },
      token: process.env.BLOB_READ_WRITE_TOKEN,
      clientUploads: true,
    }),
  ],
})
