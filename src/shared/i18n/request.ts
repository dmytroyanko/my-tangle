import { hasLocale } from 'next-intl'
import { getRequestConfig } from 'next-intl/server'
import { locale as localeParam } from 'next/root-params'

import { routing } from './routing'

// The locale from the root layout's [locale] segment: works on cached pages, the 404 included, where
// reading the request headers would fail.
async function rootLocale() {
  try {
    return await localeParam()
  } catch {
    // Expected outside Server Components (server actions): the headers below are the fallback.
    return undefined
  }
}

export default getRequestConfig(async (params) => {
  // Accessing `requestLocale` reads the headers, so it comes last.
  const requested = params.locale ?? (await rootLocale()) ?? (await params.requestLocale)
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale

  return {
    locale,
    messages: (await import(`../../../messages/${locale}.json`)).default,
  }
})
