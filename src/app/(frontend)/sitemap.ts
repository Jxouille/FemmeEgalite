import type { MetadataRoute } from 'next'
import { getPayloadClient } from '@/lib/data'
import { publicPath } from '@/utilities/preview'

export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000'
  const payload = await getPayloadClient()
  const opts = { limit: 5000, depth: 0, pagination: false } as const
  const [articles, pages, cats] = await Promise.all([
    payload.find({ collection: 'articles', ...opts, where: { _status: { equals: 'published' } } }),
    payload.find({ collection: 'pages', ...opts, where: { _status: { equals: 'published' } } }),
    payload.find({ collection: 'categories', ...opts }),
  ])
  return [
    { url: `${base}/`, changeFrequency: 'weekly', priority: 1 },
    { url: `${base}/articles`, changeFrequency: 'weekly' },
    ...pages.docs.map((p) => ({ url: base + publicPath('pages', p.slug), lastModified: p.updatedAt })),
    ...cats.docs.map((c) => ({ url: base + publicPath('categories', c.slug), lastModified: c.updatedAt })),
    ...articles.docs.map((a) => ({
      url: base + publicPath('articles', a.slug),
      lastModified: a.updatedAt,
    })),
  ]
}
