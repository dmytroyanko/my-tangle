'use client'

import NextLink from 'next/link'
import { useLocale, useTranslations } from 'next-intl'

import { cn } from '@/shared/lib/utils'
import { getPathname, routing, usePathname, type Locale } from '@/shared/i18n'

const labels = { uk: 'UA', ru: 'RU' } as const

// Links to the same page in each language. Plain links (not a select) so crawlers can follow them.
//
// The address is the page's own address in that language, the one its hreflang gives: the path of the
// other language's slug when it differs (`localizedPaths`), without a locale prefix for Ukrainian. The
// i18n Link is not used here: for another language it adds the prefix (/uk/...) and the proxy then
// redirects, so every page would link to a redirect.
export function LocaleSwitcher({
  localizedPaths,
  className,
}: {
  localizedPaths: Record<Locale, string>[]
  className?: string
}) {
  const t = useTranslations('LocaleSwitcher')
  const locale = useLocale() as Locale
  const pathname = usePathname()
  const paths = localizedPaths.find((item) => item[locale] === pathname)

  return (
    <nav aria-label={t('label')} className={cn('flex items-center gap-1', className)}>
      {routing.locales.map((l, i) => (
        <span key={l} className="flex items-center gap-1">
          {i > 0 && <span className="text-muted-foreground" aria-hidden="true">/</span>}
          <NextLink
            href={getPathname({ locale: l, href: paths?.[l] ?? pathname })}
            hrefLang={l}
            aria-current={l === locale ? 'true' : undefined}
            className={cn(
              'rounded px-1 font-semibold transition-colors',
              l === locale ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {labels[l]}
          </NextLink>
        </span>
      ))}
    </nav>
  )
}
