import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { hasLocale, NextIntlClientProvider } from 'next-intl'
import { Open_Sans } from 'next/font/google'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import React from 'react'

import { getBundleDiscount } from '@/entities/cart'
import { getTrackingTags, TrackingNoscript, TrackingTags } from '@/entities/tracking-tag'
import { isProductionSite, siteUrl } from '@/shared/config'
import { routing } from '@/shared/i18n'
import { ScrollToTop } from '@/shared/ui/scroll-to-top'
import { CartSheet } from '@/widgets/cart-sheet'
import { Footer } from '@/widgets/footer'
import { Header } from '@/widgets/header'
import '../globals.css'

const openSans = Open_Sans({
  subsets: ['latin', 'cyrillic'],
  display: 'swap',
  variable: '--font-open-sans',
})

type Props = {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}

// Pages render on the first visit and are cached; the build has no database, so none are prerendered ([]).
// Admin saves clear the cache (hooks/revalidateSite.ts); the hour covers changes made outside the admin.
export const revalidate = 3600

export function generateStaticParams() {
  return []
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'Metadata' })

  return {
    // Absolute base for canonical and hreflang URLs.
    metadataBase: new URL(siteUrl),
    title: t('title'),
    description: t('description'),
    // Tangle Teezer favicon (files in public/, shared with the admin).
    icons: {
      icon: [
        { url: '/favicon.ico', sizes: '16x16 32x32 48x48' },
        { url: '/icon.png', type: 'image/png', sizes: '134x134' },
      ],
      apple: '/icon.png',
    },
  }
}

export default async function RootLayout({ children, params }: Props) {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) notFound()
  setRequestLocale(locale)
  // No fallbacks on failure: a page without its tags or discount would stay cached as if complete, while a
  // failed render keeps the previous cached version (or shows the error page).
  const bundlePercent = await getBundleDiscount()
  const tFooter = await getTranslations('Footer')
  // Analytics only on the live shop, so staging and development visits stay out of the statistics.
  const trackingTags = isProductionSite ? await getTrackingTags() : []

  return (
    // Extensions such as Google Tag Assistant add attributes to <html> before React loads; this tag only.
    <html
      lang={locale}
      className={openSans.variable}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <body className="flex min-h-svh flex-col">
        <TrackingNoscript tags={trackingTags} />
        <NextIntlClientProvider>
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
          <CartSheet bundlePercent={bundlePercent} />
          <ScrollToTop label={tFooter('toTop')} />
        </NextIntlClientProvider>
        <TrackingTags tags={trackingTags} />
      </body>
    </html>
  )
}
