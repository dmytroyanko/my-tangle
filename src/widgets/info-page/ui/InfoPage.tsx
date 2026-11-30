import { getTranslations } from 'next-intl/server'
import type { ReactNode } from 'react'

import type { PageData } from '@/entities/page'
import { defaultOgImage, siteUrl } from '@/shared/config'
import { absoluteUrl, type Locale } from '@/shared/i18n'
import { articleJsonLd, faqJsonLd, webPageJsonLd } from '@/shared/lib/structured-data'
import { Breadcrumbs } from '@/shared/ui/breadcrumbs'
import { FaqList } from '@/shared/ui/faq-list'
import { JsonLd } from '@/shared/ui/json-ld'
import { pageTitleClassName } from '@/shared/ui/page-header'
import { articleClassName, RichText } from '@/shared/ui/rich-text'

type Props = {
  page: PageData
  // This page's path in the current locale, e.g. /kak-myt-tangle-teezer.
  path: string
  locale: Locale
  // Shown under the text, e.g. a way back to the catalog.
  children?: ReactNode
}

// An information page from Payload (an article such as "How to clean a Tangle Teezer", or the FAQ): title,
// text with photos, questions by topic, and what the route adds under it.
export async function InfoPage({ page, path, locale, children }: Props) {
  const tCrumbs = await getTranslations('Breadcrumbs')

  return (
    <>
      <JsonLd
        data={
          page.isArticle
            ? articleJsonLd({
                url: absoluteUrl(locale, path),
                headline: page.title,
                description: page.meta.description ?? undefined,
                // The social preview, else the shared one: Google wants an image for an article.
                image: new URL((page.meta.image ?? defaultOgImage).url, siteUrl).href,
                dateModified: page.updatedAt,
                locale,
              })
            : webPageJsonLd({
                url: absoluteUrl(locale, path),
                name: page.title,
                description: page.meta.description ?? undefined,
                dateModified: page.updatedAt,
                locale,
              })
        }
      />
      {page.faq.length > 0 && (
        <JsonLd
          data={faqJsonLd(
            page.faq.flatMap((group) =>
              group.items.map((item) => ({ question: item.question, answer: item.answerText })),
            ),
          )}
        />
      )}

      <div className="container pt-5 pb-12 md:pb-16">
        <Breadcrumbs
          home={tCrumbs('home')}
          label={tCrumbs('label')}
          locale={locale}
          items={[{ name: page.title, href: path }]}
        />

        <article className="mt-6 max-w-3xl md:mt-8">
          <h1 className={pageTitleClassName}>{page.title}</h1>
          {page.content && (
            <RichText
              data={page.content}
              headingTag="as-saved"
              className={`mt-6 ${articleClassName}`}
            />
          )}
          {page.faq.map((group, i) => (
            <section key={`${i}-${group.title}`} aria-labelledby={`faq-${i}`} className="mt-10">
              <h2 id={`faq-${i}`} className="text-xl leading-snug font-semibold md:text-2xl">
                {group.title}
              </h2>
              <FaqList items={group.items} className="mt-4" />
            </section>
          ))}
        </article>

        {children}
      </div>
    </>
  )
}
