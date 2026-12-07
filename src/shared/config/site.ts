export const productionUrl = 'https://my-tangle.com.ua'

// Absolute site origin for canonical, hreflang and structured data URLs. Read on the server.
export const siteUrl = process.env.SITE_URL || productionUrl

// The live shop: a production build at the production domain, not staging or `next dev`. Read on the server.
export const isProductionSite =
  process.env.NODE_ENV === 'production' && new URL(siteUrl).host === new URL(productionUrl).host

export const siteName = 'My-Tangle'

// The social preview of pages without a photo of their own (home, contacts, articles): the home banner
// cropped to 1200×630.
export const defaultOgImage = { url: '/og-image.jpg', width: 1200, height: 630 }
