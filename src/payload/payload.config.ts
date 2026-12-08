import { postgresAdapter } from '@payloadcms/db-postgres'
import { nodemailerAdapter } from '@payloadcms/email-nodemailer'
import { s3Storage } from '@payloadcms/storage-s3'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { en } from '@payloadcms/translations/languages/en'
import { uk } from '@payloadcms/translations/languages/uk'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { Categories } from './collections/Categories'
import { Products } from './collections/Products'
import { Pages } from './collections/Pages'
import { Orders } from './collections/Orders'
import { PaymentMethods } from './collections/PaymentMethods'
import { TrackingTags } from './collections/TrackingTags'
import { HomePage } from './globals/HomePage'
import { MerchantFeed } from './globals/MerchantFeed'
import { OrderNotifications } from './globals/OrderNotifications'
import { ShopSettings } from './globals/ShopSettings'
import { globalRevalidatesSite, revalidatesSite } from './hooks/revalidateSite'
import { requireEnv } from '@/shared/lib/env'
import { migrations } from './migrations'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

// An admin language under the label people see in the language picker.
const named = <L extends typeof uk>(language: L, name: string): L => ({
  ...language,
  translations: {
    ...language.translations,
    general: { ...language.translations.general, thisLanguage: name },
  },
})

export default buildConfig({
  admin: {
    user: Users.slug,
    // Same favicon as the site (files in public/).
    meta: {
      icons: [
        { rel: 'icon', url: '/favicon.ico', sizes: '16x16 32x32 48x48' },
        { rel: 'icon', type: 'image/png', url: '/icon.png', sizes: '134x134' },
      ],
    },
    importMap: {
      // Custom admin component paths are resolved from src/.
      baseDir: path.resolve(dirname, '..'),
    },
  },
  // Collections the site shows clear its page cache on save; orders and users are not shown.
  collections: [
    revalidatesSite(Products),
    revalidatesSite(Categories),
    Orders,
    revalidatesSite(PaymentMethods),
    revalidatesSite(Pages),
    revalidatesSite(Media),
    Users,
    revalidatesSite(TrackingTags),
  ],
  globals: [
    globalRevalidatesSite(ShopSettings),
    globalRevalidatesSite(HomePage),
    MerchantFeed,
    OrderNotifications,
  ],
  editor: lexicalEditor(),
  // Content languages. Keep in sync with src/shared/i18n/routing.ts.
  localization: {
    // Labels as people read them ("UA"); the code stays the ISO 639-1 one (`uk`).
    locales: [
      { label: 'UA', code: 'uk' },
      { label: 'RU', code: 'ru' },
    ],
    defaultLocale: 'uk',
    // Untranslated fields show the Ukrainian text instead of being empty.
    fallback: true,
  },
  // Admin panel interface languages (the site's languages are `localization` above), named "UA" and "EN"
  // in the account's language picker.
  i18n: {
    supportedLanguages: { uk: named(uk, 'UA'), en: named(en, 'EN') },
    fallbackLanguage: 'uk',
  },
  secret: requireEnv('PAYLOAD_SECRET'),
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    pool: {
      connectionString: requireEnv('DATABASE_URL'),
    },
    migrationDir: path.resolve(dirname, 'migrations'),
    // Dev uses schema push; production applies these on startup.
    prodMigrations: migrations,
  }),
  sharp,
  // Emails (new orders to the shop and the customer, password resets) go through SMTP when SMTP_HOST is set;
  // without it Payload prints them to the console.
  email: process.env.SMTP_HOST
    ? nodemailerAdapter({
        defaultFromAddress: process.env.EMAIL_FROM || 'info@my-tangle.com.ua',
        defaultFromName: 'My-Tangle',
        transportOptions: {
          host: process.env.SMTP_HOST,
          port: Number(process.env.SMTP_PORT || 587),
          secure: Number(process.env.SMTP_PORT) === 465,
          // A relay without a login gets no auth.
          auth: process.env.SMTP_USER
            ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD }
            : undefined,
        },
      })
    : undefined,
  plugins: [
    // Media goes to S3-compatible storage (Cloudflare R2) when S3_BUCKET is set, otherwise to MEDIA_DIR on disk.
    s3Storage({
      enabled: Boolean(process.env.S3_BUCKET),
      alwaysInsertFields: true,
      collections: { media: true },
      bucket: process.env.S3_BUCKET || '',
      config: {
        endpoint: process.env.S3_ENDPOINT,
        region: process.env.S3_REGION || 'auto',
        forcePathStyle: true,
        credentials: {
          accessKeyId: process.env.S3_ACCESS_KEY_ID || '',
          secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || '',
        },
      },
    }),
  ],
})
