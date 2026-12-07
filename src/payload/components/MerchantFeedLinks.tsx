import { siteUrl } from '@/shared/config'

// The feed addresses to give Merchant Center, each opening in a new tab to check what Google gets.
const feeds = [
  { label: 'Українською', path: '/feeds/google-merchant.xml' },
  { label: 'Російською', path: '/feeds/google-merchant-ru.xml' },
]

export function MerchantFeedLinks() {
  return (
    <div style={{ marginBottom: 'var(--base)' }}>
      <p style={{ marginBottom: 'calc(var(--base) / 2)' }}>Адреси фіду для Merchant Center:</p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'calc(var(--base) / 2)' }}>
        {feeds.map((feed) => {
          const url = new URL(feed.path, siteUrl).href
          return (
            <a
              key={feed.path}
              href={url}
              target="_blank"
              rel="noopener"
              className="btn btn--style-secondary btn--size-medium"
              style={{ margin: 0 }}
            >
              {feed.label}: {url}
            </a>
          )
        })}
      </div>
    </div>
  )
}
