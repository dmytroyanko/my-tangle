import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'

import { absoluteUrl, type Locale } from '@/shared/i18n'
import { pageMetadata } from '@/shared/lib/metadata'
import { storeJsonLd } from '@/shared/lib/structured-data'
import { JsonLd } from '@/shared/ui/json-ld'
import { BundleDiscount } from '@/widgets/bundle-discount'
import { CategoryShowcases } from '@/widgets/category-showcase'
import { HomeFaq } from '@/widgets/home-faq'
import { HomeFeatures } from '@/widgets/home-features'
import { HomeHero } from '@/widgets/home-hero'

// Canonical and hreflang are set per page, so pages without them (e.g. 404) do not point at the home page.
// The title keeps the old site's brand queries ("Tangle Teezer", "тангл тизер"): the home page gets almost
// all search clicks (docs/seo/search-console.md).
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'HomeMeta' })
  return pageMetadata({
    locale: locale as Locale,
    paths: '/',
    title: t('title'),
    description: t('description'),
  })
}

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)
  const tMeta = await getTranslations('Metadata')
  const tOrg = await getTranslations('Organization')

  return (
    <>
      <JsonLd
        data={storeJsonLd({
          homeUrl: absoluteUrl(locale as Locale, '/'),
          locale,
          description: tMeta('description'),
          streetAddress: tOrg('streetAddress'),
          locality: tOrg('locality'),
        })}
      />
      <HomeHero />
      <BundleDiscount className="pt-4 lg:pt-6" />
      {/* Categories marked for the home page in the admin. The banner button scrolls here. */}
      <CategoryShowcases id="catalog" />
      {/* Why Tangle Teezer: the brand text the old home page had, for brand searches and first-time buyers. */}
      <HomeFeatures className="border-t border-border py-12 md:py-16" />
      <HomeFaq className="pt-4 pb-16 md:pb-20" />
    </>
  )
}
