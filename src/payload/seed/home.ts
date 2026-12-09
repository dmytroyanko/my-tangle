// Imports the home page features and questions (global "home-page") from ./home.json:
//   pnpm payload run src/payload/seed/home.ts
// Safe to run again: features and questions already there (edited in the admin) are kept unless SEED_UPDATE=1.
import { readFileSync } from 'fs'

import config from '@payload-config'
import { getPayload } from 'payload'

import type { HomePage } from '../payload-types'
import { type Localized, richText, seedPath, UPDATE } from './lib'

type FaqItem = { question: string; answer: string }
type Feature = { title: string; text: string }
type FeaturesText = { title: string; intro: string; items: Feature[] }
type HomeFile = {
  features: {
    icons: NonNullable<NonNullable<HomePage['features']>['items']>[number]['icon'][]
  } & Localized<FeaturesText>
  faq: Localized<FaqItem[]>
}

const data = JSON.parse(readFileSync(seedPath(import.meta.url, 'home.json'), 'utf8')) as HomeFile

const payload = await getPayload({ config })
const read = (locale: 'uk' | 'ru') =>
  payload.findGlobal({ slug: 'home-page', locale, depth: 0, fallbackLocale: false })

// Features are one list for both languages with translated texts: the Russian texts are written to the rows
// saved with the Ukrainian ones (matched by row id); rows sent without ids would replace them.
if ((await read('uk')).features?.items?.length && !UPDATE) {
  payload.logger.info('home-page: has features, skipped')
} else {
  let ids: (string | null | undefined)[] = []
  for (const locale of ['uk', 'ru'] as const) {
    const text = data.features[locale]
    const home = await payload.updateGlobal({
      slug: 'home-page',
      locale,
      data: {
        features: {
          title: text.title,
          intro: text.intro,
          items: data.features.icons.map((icon, i) => ({
            id: ids[i],
            icon,
            title: text.items[i].title,
            text: richText(text.items[i].text) as never,
          })),
        },
      },
    })
    ids = (home.features?.items ?? []).map((row) => row.id)
  }
  payload.logger.info('home-page: features saved')
}

// Kept if either language already has questions, so an editor's translation is never overwritten.
const filled = await Promise.all(
  (['uk', 'ru'] as const).map(async (locale) => Boolean((await read(locale)).faq?.length)),
)
if (filled.some(Boolean) && !UPDATE) {
  payload.logger.info('home-page: has questions, skipped')
} else {
  for (const locale of ['uk', 'ru'] as const)
    await payload.updateGlobal({
      slug: 'home-page',
      locale,
      data: {
        faq: data.faq[locale].map((item) => ({
          question: item.question,
          answer: richText(item.answer),
        })),
      },
    })
  payload.logger.info('home-page: questions saved')
}
process.exit(0)
