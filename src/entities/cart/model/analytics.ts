import { brandedName, type AnalyticsItem } from '@/shared/lib/analytics'

import type { CartLine } from './types'

// A cart line as an analytics item (see shared/lib/analytics), with the line's quantity or another one.
export const cartItem = (line: CartLine, quantity = line.quantity): AnalyticsItem => ({
  item_id: String(line.productId),
  item_name: brandedName(line.view.brand, line.view.title),
  item_brand: line.view.brand,
  item_variant: line.view.variantName || undefined,
  price: line.view.price,
  discount:
    line.view.fullPrice && line.view.fullPrice > line.view.price
      ? line.view.fullPrice - line.view.price
      : undefined,
  quantity,
})

export const cartItems = (lines: CartLine[]) => lines.map((line) => cartItem(line))
