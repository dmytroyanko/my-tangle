import { brandedName, type AnalyticsItem, type ItemList } from '@/shared/lib/analytics'

import type { ProductListView } from '../ui/ProductGrid'
import { defaultVariantIndex } from './defaultVariant'
import type { ProductCardData, ProductVariant } from './types'

// A colour of a series as an analytics item (see shared/lib/analytics).
export const productItem = (
  product: ProductCardData,
  variant: ProductVariant,
  index?: number,
  list?: ItemList,
): AnalyticsItem => ({
  ...list,
  item_id: String(variant.id),
  item_name: brandedName(product.brand, product.title),
  item_brand: product.brand,
  item_variant: variant.name || undefined,
  index,
  price: variant.price,
  discount:
    variant.fullPrice && variant.fullPrice > variant.price
      ? variant.fullPrice - variant.price
      : undefined,
})

// A product list as analytics items, in the order ProductGrid shows it: a series card stands for the colour
// it opens with, the colours-as-cards view for every colour, those in stock first.
export function productListItems(
  products: ProductCardData[],
  view: ProductListView,
  list: ItemList,
) {
  const cards =
    view === 'grid'
      ? products
          .flatMap((product) => product.variants.map((variant) => ({ product, variant })))
          .sort((a, b) => Number(b.variant.inStock) - Number(a.variant.inStock))
      : products.flatMap((product) => {
          const variant = product.variants[defaultVariantIndex(product.variants)]
          return variant ? [{ product, variant }] : []
        })
  return cards.map(({ product, variant }, index) => productItem(product, variant, index, list))
}
