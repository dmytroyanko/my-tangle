import { postgresAdapter } from '@payloadcms/db-postgres'
import { nodemailerAdapter } from '@payloadcms/email-nodemailer'
import { s3Storage } from '@payloadcms/storage-s3'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { en } from '@payloadcms/translations/languages/en'
import { ru } from '@payloadcms/translations/languages/ru'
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
import { ShopSettings } from './globals/ShopSettings'
import { globalRevalidatesSite, revalidatesSite } from './hooks/revalidateSite'
import { requireEnv } from '@/shared/lib/env'
import { migrations } from './migrations'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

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
  globals: [globalRevalidatesSite(ShopSettings), globalRevalidatesSite(HomePage), MerchantFeed],
  editor: lexicalEditor(),
  // Content languages. Keep in sync with src/shared/i18n/routing.ts.
  localization: {
    locales: [
      { label: 'Українська', code: 'uk' },
      { label: 'Русский', code: 'ru' },
    ],
    defaultLocale: 'uk',
    // Untranslated fields show the Ukrainian text instead of being empty.
    fallback: true,
  },
  // Admin panel interface languages.
  i18n: {
    supportedLanguages: { uk, ru, en },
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
  // Emails (new-order notifications, password resets) go through SMTP when SMTP_HOST is set; without it
  // Payload prints them to the console.
  email: process.env.SMTP_HOST
    ? nodemailerAdapter({
        defaultFromAddress: process.env.EMAIL_FROM || 'orders@my-tangle.com.ua',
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
