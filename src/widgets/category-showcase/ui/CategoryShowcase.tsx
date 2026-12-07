import { getLocale } from 'next-intl/server'

import { CategoryAbout, type CategoryData } from '@/entities/category'
import { ProductGrid, productListItems, type ProductCardData } from '@/entities/product'
import { AddToCartButton } from '@/features/add-to-cart'
import type { Locale } from '@/shared/i18n'
import { TrackEvent } from '@/shared/ui/track-event'

type Props = {
  category: CategoryData
  products: ProductCardData[]
  className?: string
}

// A category on the home page: heading, its series as cards, then a photo with the category description.
export async function CategoryShowcase({ category, products, className }: Props) {
  const locale = (await getLocale()) as Locale
  const slug = category.slugs[locale]
  if (!slug) return null
  const titleId = `${slug}-title`

  return (
    <section aria-labelledby={titleId} className={className}>
      <TrackEvent
        name="view_item_list"
        params={{
          items: productListItems(products, category.homeProductView),
          item_list_id: `home-category-${category.id}`,
          item_list_name: `Home: ${category.title}`,
        }}
      />
      <div className="container">
        <header className="mx-auto max-w-2xl text-center">
          <h2 id={titleId} className="text-2xl leading-tight md:text-[1.75rem]">
            {category.heading}
          </h2>
          {category.subtitle && (
            <p className="mt-3 text-base text-muted-foreground">{category.subtitle}</p>
          )}
        </header>

        <ProductGrid
          products={products}
          buy={<AddToCartButton />}
          view={category.homeProductView}
          className="mt-8 md:mt-10"
        />
        <CategoryAbout category={category} headingLevel="h3" className="mt-12 md:mt-16" />
      </div>
    </section>
  )
}
