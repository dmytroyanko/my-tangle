# Old and new pages compared (2026-11-27)

Every indexable page of the old site (`docs/seo/old-site-crawl.md`) against its new pair on the dev server: the
Russian page the old URL redirects to, and its Ukrainian version. Words are all visible text of the page (menus
included), so they compare the size of a page, not only its own copy.

## Per page

| Old URL | New URL (ru) | Title | Description | H1 | Words old → new | JSON-LD new |
|---|---|---|---|---|---|---|
| `/` | `/ru` | same | same | same (not in capitals) | 1650 → 2113 | OnlineStore, WebSite |
| `/the-wet-detangler.html` | `/ru/tangle-teezer-the-ultimate-detangler` | same | same | same | 1818 → 925 | BreadcrumbList |
| `/the-complete-carebrush.html` | `/ru/tangle-teezer-the-complete-carebrush` | same | edited | same | 745 → 712 | BreadcrumbList |
| `/the-original-children-mini.html` | `/ru/tangle-teezer-the-original-children-mini` | same | "и динозаврами" dropped | same | 712 → 644 | BreadcrumbList |
| `/compact-styler.html` | `/ru/tangle-teezer-compact-styler` | same | same | same | 1089 → 562 | Product, ProductGroup, BreadcrumbList |
| `/easy-dry-go.html` | `/ru/tangle-teezer-easy-dry-go` | same | same | same | 674 → 550 | Product, ProductGroup, BreadcrumbList |
| `/the-ultimate.html` | `/ru/tangle-teezer-the-ultimate-styler` | same | same | same | 654 → 551 | Product, ProductGroup, BreadcrumbList |
| `/back-combing-hairbrush.html` | `/ru/tangle-teezer-back-combing-hairbrush` | same | same | same | 429 → 475 | Product, ProductGroup, BreadcrumbList |
| `/the-scalp-exfoliator-and-massager.html` | `/ru/tangle-teezer-the-scalp-exfoliator-and-massager` | same | edited | same | 615 → 537 | Product, ProductGroup, BreadcrumbList |
| `/rezinki-invisibobble.html` | `/ru/rezinki-invisibobble` | same | models updated | same | 1627 → 719 | BreadcrumbList |
| `/kak-otlichit-original.html` | `/ru/kak-otlichit-original` | same | extended | "от подделки" added | 457 → 418 | Article, BreadcrumbList |
| `/kak-myt-tangle-teezer.html` | `/ru/kak-myt-tangle-teezer` | same | extended | same | 296 → 512 | Article, BreadcrumbList |
| `/kontakty.html` | `/ru/kontakty` | rewritten | rewritten | same | 130 → 277 | ContactPage, OnlineStore, BreadcrumbList |

"Same" ignores the dash: " – " everywhere instead of "-" and "—".

All new pages: status 200, `lang`, a self canonical, hreflang uk/ru/x-default, one H1, no `noindex`; og:title equals
the title. Images without alt are only the decorative menu icons (`alt=""`, correct).

## Findings

- **Fixed:** next-intl sent an hreflang `Link` header built from the current path, so pages whose slug differs per
  language (articles, Invisibobble) announced a wrong Ukrainian address that redirects. Turned off
  (`alternateLinks: false`); hreflang stays in the HTML.
- **Fewer words on categories with several series** (The Ultimate Detangler, Compact Styler, Invisibobble): the old
  page listed every colour with its text; the new one lists series that have their own pages. The page's own copy
  (description, FAQ) is there; not a content loss.
- **Product markup:** the old site had Product + AggregateOffer on every category. Categories with one series still
  have it (Product, ProductGroup); categories with several series (The Ultimate Detangler, The Complete Carebrush,
  The Original Mini, Invisibobble) have only BreadcrumbList, the offers are on the series pages.
- **Fixed: H1 lost keywords** on four pages; the old wording is back (and the same in Ukrainian): "Расчески Tangle
  Teezer Compact Styler", "Расчески Tangle Teezer The Ultimate Styler", "Tangle Teezer The Ultimate Volumizer для
  укладки и начеса", "Резинки для волос Invisibobble". The category heading is also the section title on the home page.
- **Fixed: no og:image** on the home page, the contacts page and "Как отличить оригинал": pages without a photo of
  their own now share `public/og-image.jpg`, the home banner cropped to 1200×630.
- **Photos missing in "Как отличить оригинал"**: the old article had three photos of an original next to a copy
  (`copy1.jpg`, `copy2.jpg`, `copy3.jpg`, alt "Tangle Teezer оригинал и копия/подделка") and its own og:image; the new
  one has no photos. Not brought back for now (owner, 2026-11-27).
- **Long descriptions** (over ~160 characters, cut in search results): The Complete Carebrush, The Original Mini,
  The Ultimate Styler, The Scalp Exfoliator, Invisibobble. The old ones were as long.
