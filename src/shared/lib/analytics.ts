// Ecommerce events for Google Analytics 4 (Google Ads imports them from there) and the Meta Pixel. A no-op
// where the tags are not on the page: the layout renders them only on the live shop.

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void
    fbq?: (...args: unknown[]) => void
  }
}

export const CURRENCY = 'UAH'

// One product in an event. item_id is the product (colour) id from Payload, the id the Merchant Center feed
// uses too, so Ads matches events to feed items.
export type AnalyticsItem = {
  item_id: string
  item_name: string
  item_brand?: string
  item_variant?: string
  item_list_id?: string
  item_list_name?: string
  index?: number
  price: number
  // Off the full price, per unit.
  discount?: number
  quantity?: number
}

export type AnalyticsEvent =
  | 'view_item_list'
  | 'select_item'
  | 'view_item'
  | 'add_to_cart'
  | 'remove_from_cart'
  | 'view_cart'
  | 'begin_checkout'
  | 'purchase'

export type AnalyticsParams = {
  items: AnalyticsItem[]
  item_list_id?: string
  item_list_name?: string
  // The order number, for purchase: GA4 counts an order once even if the event is sent again.
  transaction_id?: string
  // The amount; by default the items' prices times their quantities.
  value?: number
}

const metaEvents: Partial<Record<AnalyticsEvent, string>> = {
  view_item: 'ViewContent',
  add_to_cart: 'AddToCart',
  begin_checkout: 'InitiateCheckout',
  purchase: 'Purchase',
}

// A product list on the site: a home page block, a category, the other series on a product page.
export type ItemList = { item_list_id: string; item_list_name: string }

// The list a product was picked from, kept for the session, so its cart and purchase events credit the list
// (GA4's item list reports).
const LISTS_KEY = 'my-tangle-item-lists'

function readLists(): Record<string, ItemList> {
  try {
    return JSON.parse(sessionStorage.getItem(LISTS_KEY) ?? '{}') ?? {}
  } catch {
    return {}
  }
}

export function rememberList(itemId: string, list: ItemList) {
  try {
    sessionStorage.setItem(LISTS_KEY, JSON.stringify({ ...readLists(), [itemId]: list }))
  } catch {
    // Storage blocked: the events go without the list.
  }
}

const rememberedList = (itemId: string): ItemList | undefined =>
  typeof window === 'undefined' ? undefined : readLists()[itemId]

// The tags start after hydration, so an event sent as a page opens can come first: it waits for them, up to
// 3 s (there are no tags on staging and in development).
function whenTagsReady(send: () => void, tries = 0) {
  if (window.gtag || window.fbq) send()
  else if (tries < 10) setTimeout(() => whenTagsReady(send, tries + 1), 300)
}

export function trackEvent(
  name: AnalyticsEvent,
  { items: eventItems, value, ...params }: AnalyticsParams,
) {
  if (typeof window === 'undefined' || !eventItems.length) return
  // A product picked from a list in this session keeps crediting that list (view, cart, purchase).
  const items = eventItems.map((item) =>
    item.item_list_id ? item : { ...rememberedList(item.item_id), ...item },
  )
  const amount = value ?? items.reduce((sum, item) => sum + item.price * (item.quantity ?? 1), 0)
  // List events carry no amount.
  const money =
    name === 'view_item_list' || name === 'select_item' ? {} : { currency: CURRENCY, value: amount }
  const metaEvent = metaEvents[name]

  whenTagsReady(() => {
    window.gtag?.('event', name, { ...money, ...params, items })
    if (metaEvent)
      window.fbq?.(
        'track',
        metaEvent,
        {
          ...money,
          content_type: 'product',
          content_ids: items.map((item) => item.item_id),
          contents: items.map((item) => ({ id: item.item_id, quantity: item.quantity ?? 1 })),
        },
        // Lets Meta merge it with the same order reported from the server later (Conversions API).
        params.transaction_id ? { eventID: `order-${params.transaction_id}` } : undefined,
      )
  })
}

// The name with the brand ("Tangle Teezer The Ultimate Detangler"), unless it already starts with it.
export const brandedName = (brand: string | undefined, title: string) =>
  !brand || title.startsWith(brand) ? title : `${brand} ${title}`
