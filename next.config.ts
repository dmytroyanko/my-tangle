import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import createNextIntlPlugin from 'next-intl/plugin'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)

const withNextIntl = createNextIntlPlugin('./src/shared/i18n/request.ts')

// The old Webflow site (Russian, URLs ending in `.html`): each indexed page, straight to its new address (see
// README, "Redirects at cutover"). Any other `.html` URL is a 404.
const legacyRedirects: Record<string, string> = {
  '/index.html': '/ru',
  '/the-wet-detangler.html': '/ru/tangle-teezer-the-ultimate-detangler',
  '/the-original.html': '/ru/tangle-teezer-the-ultimate-detangler',
  '/the-complete-carebrush.html': '/ru/tangle-teezer-the-complete-carebrush',
  '/the-original-children-mini.html': '/ru/tangle-teezer-the-original-children-mini',
  '/compact-styler.html': '/ru/tangle-teezer-compact-styler',
  '/easy-dry-go.html': '/ru/tangle-teezer-easy-dry-go',
  '/round-tool.html': '/ru/tangle-teezer-easy-dry-go',
  '/the-ultimate.html': '/ru/tangle-teezer-the-ultimate-styler',
  '/back-combing-hairbrush.html': '/ru/tangle-teezer-back-combing-hairbrush',
  '/the-scalp-exfoliator-and-massager.html': '/ru/tangle-teezer-the-scalp-exfoliator-and-massager',
  '/rezinki-invisibobble.html': '/ru/rezinki-invisibobble',
  '/kak-otlichit-original.html': '/ru/kak-otlichit-original',
  '/kak-myt-tangle-teezer.html': '/ru/kak-myt-tangle-teezer',
  '/kontakty.html': '/ru/kontakty',
}

const nextConfig: NextConfig = {
  output: 'standalone',
  // Caddy compresses (zstd/gzip on both cores, deploy/Caddyfile); Node's gzip would block the render thread.
  compress: false,
  // Page cache in memory only, LRU: the whole site is ~200 MB, and bots' junk 404s cannot fill the disk.
  cacheMaxMemorySize: 256 * 1024 * 1024,
  experimental: { isrFlushToDisk: false },
  async redirects() {
    return Object.entries(legacyRedirects).map(([source, destination]) => ({
      source,
      destination,
      statusCode: 301,
    }))
  },
  images: {
    localPatterns: [
      {
        pathname: '/api/media/file/**',
      },
    ],
  },
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }

    return webpackConfig
  },
  turbopack: {
    root: path.resolve(dirname),
  },
}

export default withPayload(withNextIntl(nextConfig), { devBundleServerPackages: false })
