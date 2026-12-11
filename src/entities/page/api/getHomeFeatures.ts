import config from '@payload-config'
import { getPayload } from 'payload'

import type { HomePage } from '@/payload/payload-types'
import type { Locale } from '@/shared/i18n'

export type HomeFeature = NonNullable<NonNullable<HomePage['features']>['items']>[number]
export type HomeFeatures = { title: string; intro: string; items: HomeFeature[] }

// The brand's features on the home page (global "home-page") in the given language.
export async function getHomeFeatures(locale: Locale): Promise<HomeFeatures> {
  const payload = await getPayload({ config })
  const { features } = await payload.findGlobal({ slug: 'home-page', locale, depth: 0 })
  return {
    title: features?.title ?? '',
    intro: features?.intro ?? '',
    items: features?.items ?? [],
  }
}
