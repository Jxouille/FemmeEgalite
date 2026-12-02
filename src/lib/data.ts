import config from '@payload-config'
import { draftMode } from 'next/headers'
import { getPayload, type Where } from 'payload'
import { cache } from 'react'
import type { Article, Category, Media, Page } from '@/payload-types'
import { publicPath } from '@/utilities/preview'

export const getPayloadClient = cache(() => getPayload({ config }))

/** Le mode brouillon est activé par /apercu (réservé aux personnes connectées à l'admin). */
export const isDraft = cache(async () => (await draftMode()).isEnabled)

export const getParametres = cache(async () => {
  const payload = await getPayloadClient()
  return payload.findGlobal({ slug: 'parametres', depth: 1 })
})

export const getNavigation = cache(async () => {
  const payload = await getPayloadClient()
  return payload.findGlobal({ slug: 'navigation', depth: 1 })
})

export const getAccueil = cache(async () => {
  const payload = await getPayloadClient()
  const draft = await isDraft()
  return payload.findGlobal({ slug: 'accueil', depth: 2, draft, overrideAccess: draft })
})

export const PAR_PAGE = 12

export async function findArticles(opts: {
  where?: Where
  page?: number
  limit?: number
  sort?: string
  depth?: number
}) {
  const payload = await getPayloadClient()
  const draft = await isDraft()
  return payload.find({
    collection: 'articles',
    where: opts.where,
    page: opts.page ?? 1,
    limit: opts.limit ?? PAR_PAGE,
    sort: opts.sort ?? '-datePublication',
    depth: opts.depth ?? 1,
    draft,
    overrideAccess: draft,
  })
}

export async function findBySlug<T extends 'articles' | 'pages' | 'categories'>(
  collection: T,
  slug: string,
) {
  const payload = await getPayloadClient()
  const draft = collection === 'categories' ? false : await isDraft()
  const res = await payload.find({
    collection,
    where: { slug: { equals: decodeURIComponent(slug) } },
    limit: 1,
    depth: 2,
    draft,
    overrideAccess: draft,
  })
  return (res.docs[0] ?? null) as unknown as
    | (T extends 'articles' ? Article : T extends 'pages' ? Page : Category)
    | null
}

/** Catégorie + toutes ses sous-catégories (pour lister aussi leurs articles). */
export async function categoryWithChildren(id: number): Promise<number[]> {
  const payload = await getPayloadClient()
  const all = await payload.find({ collection: 'categories', limit: 1000, depth: 0, pagination: false })
  const ids = new Set<number>([id])
  let grew = true
  while (grew) {
    grew = false
    for (const c of all.docs) {
      const parent = typeof c.parent === 'object' ? c.parent?.id : c.parent
      if (parent && ids.has(parent) && !ids.has(c.id)) {
        ids.add(c.id)
        grew = true
      }
    }
  }
  return [...ids]
}

type LinkLike = {
  typeLien?: string | null
  page?: number | Page | null
  categorie?: number | Category | null
  article?: number | Article | null
  url?: string | null
}

/** Transforme un champ « lien » (menu, bandeau…) en adresse. */
export function hrefFromLink(link?: LinkLike | null): string | null {
  if (!link) return null
  switch (link.typeLien) {
    case 'page':
      return typeof link.page === 'object' && link.page ? publicPath('pages', link.page.slug) : null
    case 'categorie':
      return typeof link.categorie === 'object' && link.categorie
        ? publicPath('categories', link.categorie.slug)
        : null
    case 'article':
      return typeof link.article === 'object' && link.article
        ? publicPath('articles', link.article.slug)
        : null
    case 'url':
      return link.url || null
    default:
      return null
  }
}

export function mediaUrl(m?: number | Media | null, size?: 'vignette' | 'moyenne' | 'grande') {
  if (!m || typeof m !== 'object') return null
  if (size && m.sizes?.[size]?.url) return m.sizes[size]!.url!
  return m.url ?? null
}

export function formatDate(d?: string | null) {
  if (!d) return ''
  return new Date(d).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Europe/Paris',
  })
}
