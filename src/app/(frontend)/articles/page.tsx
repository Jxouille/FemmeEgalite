import type { Metadata } from 'next'
import React from 'react'
import { ArticleCard, Pagination } from '@/components/ArticleCard'
import { findArticles } from '@/lib/data'

export const metadata: Metadata = { title: 'Toutes les actualités' }

export default async function TousLesArticles({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>
}) {
  const page = Math.max(1, Number((await searchParams).page) || 1)
  const res = await findArticles({ page })
  return (
    <>
      <h1>Toutes les actualités</h1>
      <p className="meta">{res.totalDocs} articles, du plus récent au plus ancien.</p>
      <div className="grille grille--3">
        {res.docs.map((a) => (
          <ArticleCard key={a.id} article={a} titreNiveau={2} />
        ))}
      </div>
      <Pagination page={res.page || 1} totalPages={res.totalPages} base="/articles" />
    </>
  )
}
