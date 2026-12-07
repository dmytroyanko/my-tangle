import { getMerchantFeed } from '@/entities/product'
import type { Locale } from '@/shared/i18n'

// Google Merchant Center feeds, one per language (admin: Маркетинг → Фід Google Merchant). Built on every
// fetch, so prices and stock are current; Merchant Center fetches them on its schedule.
const feeds: Record<string, Locale> = {
  'google-merchant.xml': 'uk',
  'google-merchant-ru.xml': 'ru',
}

export const dynamic = 'force-dynamic'

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const locale = feeds[(await params).file]
  const xml = locale ? await getMerchantFeed(locale) : null
  if (!xml) return new Response('Not found', { status: 404 })
  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      // Fetched by Merchant Center, never shown in search results.
      'X-Robots-Tag': 'noindex',
    },
  })
}
