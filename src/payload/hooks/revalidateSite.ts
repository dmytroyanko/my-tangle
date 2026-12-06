import { revalidatePath } from 'next/cache'
import { after } from 'next/server'
import type { CollectionConfig, GlobalConfig } from 'payload'

// Any save clears the whole site's page cache: every page shows the menu and footer, and a product appears
// on several pages. Deferred with `after`, so pages re-render only once the save's transaction is committed.
function revalidateSite() {
  try {
    // '/' covers every page; '/[locale]' would miss them, as cache tags include the (frontend) route group.
    after(() => revalidatePath('/', 'layout'))
  } catch {
    // Outside a request (payload run scripts): no cache here; the site's hourly revalidate covers it.
  }
}

// For a collection the site shows.
export function revalidatesSite(collection: CollectionConfig): CollectionConfig {
  const hooks = collection.hooks ?? {}
  return {
    ...collection,
    hooks: {
      ...hooks,
      afterChange: [
        ...(hooks.afterChange ?? []),
        ({ doc }) => {
          revalidateSite()
          return doc
        },
      ],
      afterDelete: [
        ...(hooks.afterDelete ?? []),
        ({ doc }) => {
          revalidateSite()
          return doc
        },
      ],
    },
  }
}

// For a global the site shows.
export function globalRevalidatesSite(global: GlobalConfig): GlobalConfig {
  const hooks = global.hooks ?? {}
  return {
    ...global,
    hooks: {
      ...hooks,
      afterChange: [
        ...(hooks.afterChange ?? []),
        ({ doc }) => {
          revalidateSite()
          return doc
        },
      ],
    },
  }
}
