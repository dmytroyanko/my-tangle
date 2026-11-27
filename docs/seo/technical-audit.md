# Technical audit (2026-11-27)

Every URL of the sitemap on the dev server (366: home, categories, series, products, pages, contacts, in both
languages) with its tags and structured data, and every internal link and image on those pages (1077).

## Clean

- Every sitemap URL returns 200; no broken internal links or images.
- Every page: title, description, a self canonical equal to its sitemap URL, hreflang uk/ru/x-default equal to the
  sitemap's and reciprocal, `lang` matching the URL, exactly one H1, no skipped heading levels, no `noindex`.
- No duplicate titles or descriptions; no page in the sitemap without an internal link to it.
- All JSON-LD parses.

## Fixed

- **The language switcher linked to redirects.** The i18n `Link` adds the locale prefix for another language, so
  every page linked to `/uk/...` (307 to `/...`), and pages whose slug differs by language linked to
  `/ru/<Ukrainian slug>` (308). The switcher now links to the page's own address in each language, the one its
  hreflang gives: the header reads the paths that differ by language (`getLocalizedPaths`: categories, products,
  pages, code routes).
- **Article structured data on service pages.** Only guides are articles now: pages have an "Стаття" checkbox
  (`isArticle`, set on "How to clean" and "How to tell an original"); the others (delivery, FAQ, returns, offer,
  privacy) are a `WebPage`. An article without a social preview image of its own uses the shared one. No
  `datePublished`: the pages' creation date is when they were moved, not written.
- **Home URL with and without a trailing slash.** The sitemap and structured data wrote `https://my-tangle.com.ua/`,
  the canonical and hreflang `https://my-tangle.com.ua`; both use the form without the slash now.
- **Article number.** Products had a `sku` field that nothing used. It is now the supplier's article number, an
  EAN-13 barcode (read from shop.beauty-brands.com.ua, kept in the catalog seed per colour), shown as the last row
  of the product's characteristics ("Артикул") and given in Product JSON-LD as `sku` and `gtin13` (also in a
  series' ProductGroup variants). Colours the supplier does not have are out of stock, without one.

## Not an issue

- Colours inside a series' ProductGroup have no brand or description of their own: the group gives them once,
  and each colour's own page has a full Product.

## Left for staging

- Speed and Core Web Vitals: PageSpeed Insights on the staging build (the dev server is not optimized, its numbers
  mean nothing).
- Caching: every page renders per request (`force-dynamic`), and the header reads the menu and every category,
  product and page slug (`getLocalizedPaths`, for the language switcher) on each view. Cache them across requests
  together with the pages (Next.js cache tags, revalidated from Payload `afterChange` hooks), so an admin edit shows
  at once and a page view does not query the database for the header.
