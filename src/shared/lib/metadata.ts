import type { Metadata } from 'next'

import { defaultOgImage, siteName } from '@/shared/config'
import { alternates, type Locale, routing } from '@/shared/i18n'

import type { ImageData } from './media'

// Open Graph wants a language with its country.
const ogLocales: Record<Locale, string> = { uk: 'uk_UA', ru: 'ru_RU' }

// Metadata of an indexable page: title, description, canonical and hreflang, and the social preview.
export function pageMetadata({
  locale,
  paths,
  title,
  description,
  image,
  type,
}: {
  locale: Locale
  // The page's path in every language that has it, or one path shared by all.
  paths: string | Partial<Record<Locale, string>>
  title: string
  description?: string
  image?: ImageData | null
  // 'article' for information pages; the default is a website (Next has no 'product').
  type?: 'article'
}): Metadata {
  const links = alternates(locale, paths)
  // A page without its own path in this language shows another language's content, the one its canonical is in.
  const shown = routing.locales.find((l) => links?.languages[l] === links?.canonical) ?? locale
  return {
    title,
    description,
    alternates: links,
    // No og:locale:alternate: Facebook would ask for the other language at this same URL (?fb_locale=), but each
    // language has its own URL, linked by hreflang.
    openGraph: {
      type: type ?? 'website',
      url: links?.canonical,
      locale: ogLocales[shown],
      title,
      description,
      siteName,
      images: [image ?? defaultOgImage],
    },
  }
}
