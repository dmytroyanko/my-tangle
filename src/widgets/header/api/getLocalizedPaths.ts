import { cache } from 'react'

import { getCategoryPaths } from '@/entities/category'
import { getPagePaths } from '@/entities/page'
import { getProductPaths } from '@/entities/product'
import { routes } from '@/shared/config'
import { routing, type Locale } from '@/shared/i18n'

export type LocalizedPath = Record<Locale, string>

// Pages whose path differs by language (articles, Invisibobble, checkout): their path in every language, so
// the language switcher links straight to the other version instead of a redirect. Pages with the same
// slug in both languages are left out: the switcher keeps the path for them.
export const getLocalizedPaths = cache(async (): Promise<LocalizedPath[]> => {
  const [categories, products, pages] = await Promise.all([
    getCategoryPaths(),
    getProductPaths(),
    getPagePaths(),
  ])
  const fromSlugs = [...categories, ...products, ...pages].flatMap(({ slugs }) =>
    routing.locales.every((locale) => slugs[locale])
      ? [Object.fromEntries(routing.locales.map((l) => [l, `/${slugs[l]}`])) as LocalizedPath]
      : [],
  )
  return [...fromSlugs, ...Object.values(routes)].filter(
    (paths) => new Set(routing.locales.map((locale) => paths[locale])).size > 1,
  )
})
