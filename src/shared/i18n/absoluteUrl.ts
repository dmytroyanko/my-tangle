import { siteUrl } from '@/shared/config'

import { getPathname } from './navigation'
import type { Locale } from './routing'

// Full address of a site path in a language, for structured data and the sitemap: /kontakty in ru gives
// https://my-tangle.com.ua/ru/kontakty. The home page has no trailing slash (https://my-tangle.com.ua),
// the form Next.js writes in its canonical and hreflang, so the sitemap and the page agree.
export const absoluteUrl = (locale: Locale, href: string) => {
  const url = new URL(getPathname({ locale, href }), siteUrl)
  return url.pathname === '/' ? url.origin : url.href
}
