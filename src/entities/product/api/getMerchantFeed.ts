import config from '@payload-config'
import { getPayload } from 'payload'

import type { Category } from '@/payload/payload-types'
import { brands, siteName, siteUrl, withBrand, type BrandKey } from '@/shared/config'
import { absoluteUrl, type Locale } from '@/shared/i18n'
import { toImage } from '@/shared/lib/media'
import { toPlainText } from '@/shared/lib/plain-text'

import { productPrice } from '../model/productPrice'

// The Google Merchant Center feed of one language (RSS 2.0 with Google's attributes), built from the
// catalog, or null while the feed is switched off. A product is one colour: `id` is its Payload id, the same
// item_id the site's analytics events send, and the colours of a series share `item_group_id`. Texts come
// in the feed's language only, without the Ukrainian fallback; a product without a slug or title in that
// language is left out.

const escapeXml = (text: string) =>
  text
    // Characters XML 1.0 does not allow.
    .replace(/[^\x09\x0A\x0D\x20-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

const tag = (name: string, value: string | number | null | undefined) =>
  value === null || value === undefined || value === ''
    ? ''
    : `<g:${name}>${escapeXml(String(value))}</g:${name}>`

const money = (value: number) => `${value.toFixed(2)} UAH`

// Google's limits.
const TITLE_MAX = 150
const DESCRIPTION_MAX = 5000
const EXTRA_IMAGES_MAX = 10

export async function getMerchantFeed(locale: Locale): Promise<string | null> {
  const payload = await getPayload({ config })
  const settings = await payload.findGlobal({ slug: 'merchant-feed', depth: 0 })
  if (!settings.enabled) return null

  const [{ docs: categories }, { docs: products }] = await Promise.all([
    payload.find({
      collection: 'categories',
      locale,
      fallbackLocale: false,
      depth: 0,
      joins: false,
      pagination: false,
      select: {
        title: true,
        parent: true,
        brand: true,
        googleProductCategory: true,
        description: true,
        productInfo: { description: true },
      },
    }),
    payload.find({
      collection: 'products',
      where: {
        _status: { equals: 'published' },
        'merchant.exclude': { not_equals: true },
      },
      sort: ['order', 'createdAt'],
      locale,
      fallbackLocale: false,
      depth: 1,
      pagination: false,
      populate: { categories: { slug: true } },
    }),
  ])
  const byId = new Map(categories.map((category) => [category.id, category]))
  const idOf = (value: number | { id: number } | null | undefined) =>
    typeof value === 'object' ? value?.id : value
  const text = (value: Category['description'] | null | undefined) =>
    value ? toPlainText(value) : ''

  const items = products.flatMap((product) => {
    const price = productPrice(product)
    const category = byId.get(idOf(product.category) ?? -1)
    if (price === null || !product.slug || !product.title || !category) return []
    const parent = byId.get(idOf(category.parent) ?? -1)
    const brandKey = (category.brand ?? parent?.brand ?? 'tangle-teezer') as BrandKey
    const name = [product.title, product.colorName].filter(Boolean).join(' ')
    const description =
      text(product.description) ||
      text(category.productInfo?.description) ||
      text(category.description) ||
      name
    const images = (product.images ?? [])
      .map(toImage)
      .flatMap((image) => (image ? [new URL(image.url, siteUrl).href] : []))
    if (!images.length) return []
    const fullPrice = product.fullPrice ?? price
    const gtin = product.sku?.trim()
    const labels = [0, 1, 2, 3, 4].map(
      (index) =>
        product.merchant?.[`customLabel${index}` as `customLabel${0 | 1 | 2 | 3 | 4}`]?.trim() ??
        '',
    )

    return [
      [
        '<item>',
        tag('id', product.id),
        tag('title', withBrand(brandKey, name).slice(0, TITLE_MAX)),
        tag('description', description.slice(0, DESCRIPTION_MAX)),
        tag('link', absoluteUrl(locale, `/${product.slug}`)),
        tag('image_link', images[0]),
        ...images.slice(1, 1 + EXTRA_IMAGES_MAX).map((url) => tag('additional_image_link', url)),
        tag('availability', product.inStock === false ? 'out_of_stock' : 'in_stock'),
        tag('price', money(fullPrice)),
        price < fullPrice ? tag('sale_price', money(price)) : '',
        tag('brand', brands[brandKey]),
        // The supplier's EAN-13; products without one say so, as Google asks.
        gtin && /^\d{8,14}$/.test(gtin) ? tag('gtin', gtin) : tag('identifier_exists', 'no'),
        tag('condition', 'new'),
        tag('item_group_id', `series-${category.id}`),
        tag('color', product.colorName),
        tag(
          'google_product_category',
          category.googleProductCategory ?? parent?.googleProductCategory,
        ),
        tag('product_type', [parent?.title, category.title].filter(Boolean).join(' > ')),
        `<g:shipping>${tag('country', 'UA')}${tag('service', 'Нова Пошта')}${tag('price', money(settings.shippingPrice))}</g:shipping>`,
        ...labels.map((label, index) => tag(`custom_label_${index}`, label)),
        '</item>',
      ].join(''),
    ]
  })

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">',
    '<channel>',
    `<title>${escapeXml(siteName)}</title>`,
    `<link>${escapeXml(absoluteUrl(locale, '/'))}</link>`,
    `<description>${escapeXml(`${siteName}: Tangle Teezer, Invisibobble`)}</description>`,
    ...items,
    '</channel>',
    '</rss>',
  ].join('\n')
}
