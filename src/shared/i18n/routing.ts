import { defineRouting } from 'next-intl/routing'

// Ukrainian is the main language and lives at the root (/), Russian under /ru.
export const routing = defineRouting({
  locales: ['uk', 'ru'],
  defaultLocale: 'uk',
  localePrefix: 'as-needed',
  // Always serve the language from the URL; never redirect by browser language or cookie.
  localeDetection: false,
  // No hreflang Link header: it is built from the current path, so a page whose slug differs per language
  // (articles, Invisibobble) would point at a wrong address. Each page sets hreflang in its own metadata.
  alternateLinks: false,
})

export type Locale = (typeof routing.locales)[number]
