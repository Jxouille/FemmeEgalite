import Link from 'next/link'
import React from 'react'
import type { Article, Category } from '@/payload-types'
import { formatDate, mediaUrl } from '@/lib/data'
import { publicPath } from '@/utilities/preview'
import { RichText, lexicalToText } from './RichText'

export function Categories({ cats }: { cats?: (number | Category)[] | null }) {
  const list = (cats || []).filter((c): c is Category => typeof c === 'object' && c !== null)
  if (!list.length) return null
  return (
    <ul className="etiquettes" aria-label="Catégories">
      {list.map((c) => (
        <li key={c.id}>
          <Link href={publicPath('categories', c.slug)}>{c.nom}</Link>
        </li>
      ))}
    </ul>
  )
}

/** Carte compacte : image, date, titre, résumé. */
export function ArticleCard({ article, titreNiveau = 3 }: { article: Article; titreNiveau?: 2 | 3 }) {
  const img = mediaUrl(article.imageUne, 'moyenne') || premiereImage(article)
  const href = publicPath('articles', article.slug)
  const resume = article.resume || lexicalToText(article.contenu, 180)
  const H = `h${titreNiveau}` as 'h2' | 'h3'
  return (
    <article className="carte">
      {img && (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="carte__image" src={img} alt="" loading="lazy" />
      )}
      <div className="carte__corps">
        <p className="meta">
          <time dateTime={article.datePublication}>{formatDate(article.datePublication)}</time>
        </p>
        <H className="carte__titre">
          <Link href={href}>{article.titre}</Link>
        </H>
        {resume && <p className="carte__resume">{resume}</p>}
      </div>
    </article>
  )
}

/** Article complet dans un fil (comme l'ancien fil d'actualités de l'accueil). */
export function ArticleFil({ article }: { article: Article }) {
  const href = publicPath('articles', article.slug)
  const img = mediaUrl(article.imageUne, 'grande')
  return (
    <article className="fil__article">
      <header>
        <p className="meta">
          <time dateTime={article.datePublication}>{formatDate(article.datePublication)}</time>
        </p>
        <h3 className="fil__titre">
          <Link href={href}>{article.titre}</Link>
        </h3>
      </header>
      {img && (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="article__une" src={img} alt="" loading="lazy" />
      )}
      <RichText data={article.contenu} />
      <Categories cats={article.categories} />
    </article>
  )
}

function premiereImage(article: Article): string | null {
  let found: string | null = null
  const walk = (n: { type?: string; value?: unknown; children?: unknown[] }) => {
    if (found) return
    if (n.type === 'upload' && n.value && typeof n.value === 'object') {
      const m = n.value as { mimeType?: string; sizes?: { moyenne?: { url?: string } }; url?: string }
      if (m.mimeType?.startsWith('image/')) found = m.sizes?.moyenne?.url || m.url || null
    }
    n.children?.forEach((c) => walk(c as typeof n))
  }
  const root = (article.contenu as { root?: unknown } | null)?.root
  if (root) walk(root as never)
  return found
}

export function Pagination({ page, totalPages, base }: { page: number; totalPages: number; base: string }) {
  if (totalPages <= 1) return null
  const href = (p: number) => (p === 1 ? base : `${base}${base.includes('?') ? '&' : '?'}page=${p}`)
  const pages: number[] = []
  for (let p = Math.max(1, page - 2); p <= Math.min(totalPages, page + 2); p++) pages.push(p)
  return (
    <nav className="pagination" aria-label="Pagination">
      {page > 1 && <Link href={href(page - 1)}>← Précédent</Link>}
      {pages[0] > 1 && <Link href={href(1)}>1</Link>}
      {pages[0] > 2 && <span aria-hidden>…</span>}
      {pages.map((p) =>
        p === page ? (
          <span key={p} aria-current="page" className="pagination__actuelle">
            {p}
          </span>
        ) : (
          <Link key={p} href={href(p)}>
            {p}
          </Link>
        ),
      )}
      {pages[pages.length - 1] < totalPages - 1 && <span aria-hidden>…</span>}
      {pages[pages.length - 1] < totalPages && <Link href={href(totalPages)}>{totalPages}</Link>}
      {page < totalPages && <Link href={href(page + 1)}>Suivant →</Link>}
    </nav>
  )
}
