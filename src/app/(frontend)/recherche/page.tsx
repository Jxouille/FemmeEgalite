import type { Metadata } from 'next'
import Link from 'next/link'
import type { Where } from 'payload'
import React from 'react'
import { ArticleCard, Pagination } from '@/components/ArticleCard'
import { findArticles, getPayloadClient } from '@/lib/data'

export const metadata: Metadata = { title: 'Recherche', robots: { index: false } }

export default async function Recherche({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>
}) {
  const sp = await searchParams
  const q = (sp.q || '').trim().slice(0, 100)
  const page = Math.max(1, Number(sp.page) || 1)
  const mots = q.split(/\s+/).filter((m) => m.length > 1)
  const where: Where | null = mots.length
    ? {
        and: mots.map(
          (m): Where => ({ or: [{ titre: { like: m } }, { texteRecherche: { like: m } }] }),
        ),
      }
    : null

  const [articles, pages] = where
    ? await Promise.all([
        findArticles({ where, page }),
        (await getPayloadClient()).find({ collection: 'pages', where, limit: 10, depth: 0 }),
      ])
    : [null, null]

  return (
    <>
      <h1>Rechercher</h1>
      <form action="/recherche" role="search" className="recherche">
        <label htmlFor="q">Mots à rechercher</label>
        <div className="recherche__ligne">
          <input id="q" name="q" type="search" defaultValue={q} />
          <button className="bouton" type="submit">
            Rechercher
          </button>
        </div>
      </form>
      {where && articles && pages && (
        <>
          <p role="status" className="meta">
            {articles.totalDocs + pages.totalDocs} résultat(s) pour « {q} »
          </p>
          {pages.docs.length > 0 && (
            <ul className="liste-pages">
              {pages.docs.map((p) => (
                <li key={p.id}>
                  <Link href={`/${p.slug}`}>{p.titre}</Link>
                </li>
              ))}
            </ul>
          )}
          <div className="grille grille--3">
            {articles.docs.map((a) => (
              <ArticleCard key={a.id} article={a} titreNiveau={2} />
            ))}
          </div>
          <Pagination
            page={articles.page || 1}
            totalPages={articles.totalPages}
            base={`/recherche?q=${encodeURIComponent(q)}`}
          />
        </>
      )}
    </>
  )
}
