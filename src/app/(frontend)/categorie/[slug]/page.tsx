import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import React from 'react'
import { ArticleCard, Pagination } from '@/components/ArticleCard'
import { categoryWithChildren, findArticles, findBySlug, getPayloadClient } from '@/lib/data'
import { publicPath } from '@/utilities/preview'

type Props = {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ page?: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await findBySlug('categories', (await params).slug)
  if (!c) return {}
  return {
    title: c.nom,
    description: c.description || `Articles de la catégorie « ${c.nom} ».`,
    alternates: { canonical: publicPath('categories', c.slug) },
  }
}

export default async function CategoriePage({ params, searchParams }: Props) {
  const c = await findBySlug('categories', (await params).slug)
  if (!c) notFound()
  const page = Math.max(1, Number((await searchParams).page) || 1)
  const ids = await categoryWithChildren(c.id)
  const [res, enfants] = await Promise.all([
    findArticles({ where: { categories: { in: ids } }, page }),
    (await getPayloadClient()).find({
      collection: 'categories',
      where: { parent: { equals: c.id } },
      sort: 'nom',
      limit: 100,
      depth: 0,
    }),
  ])
  const parent = typeof c.parent === 'object' ? c.parent : null
  return (
    <>
      <nav aria-label="Fil d’Ariane" className="ariane">
        <Link href="/">Accueil</Link>
        {parent && (
          <>
            {' › '}
            <Link href={publicPath('categories', parent.slug)}>{parent.nom}</Link>
          </>
        )}
      </nav>
      <h1>{c.nom}</h1>
      {c.description && <p className="chapo">{c.description}</p>}
      {enfants.docs.length > 0 && (
        <ul className="etiquettes etiquettes--grandes" aria-label="Sous-catégories">
          {enfants.docs.map((e) => (
            <li key={e.id}>
              <Link href={publicPath('categories', e.slug)}>{e.nom}</Link>
            </li>
          ))}
        </ul>
      )}
      {res.docs.length === 0 ? (
        <p>Aucun article dans cette catégorie pour le moment.</p>
      ) : (
        <div className="grille grille--3">
          {res.docs.map((a) => (
            <ArticleCard key={a.id} article={a} titreNiveau={2} />
          ))}
        </div>
      )}
      <Pagination
        page={res.page || 1}
        totalPages={res.totalPages}
        base={publicPath('categories', c.slug)}
      />
    </>
  )
}
