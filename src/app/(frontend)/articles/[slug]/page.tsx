import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import React from 'react'
import { Categories } from '@/components/ArticleCard'
import { PdfDoc, RichText, lexicalToText } from '@/components/RichText'
import { findBySlug, formatDate, mediaUrl } from '@/lib/data'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = await findBySlug('articles', (await params).slug)
  if (!a) return {}
  const description = a.resume || lexicalToText(a.contenu, 160)
  const image = mediaUrl(a.imageUne, 'grande')
  return {
    title: a.titre,
    description,
    alternates: { canonical: `/articles/${a.slug}` },
    openGraph: {
      type: 'article',
      title: a.titre,
      description,
      publishedTime: a.datePublication,
      images: image ? [{ url: image }] : undefined,
    },
  }
}

export default async function ArticlePage({ params }: Props) {
  const a = await findBySlug('articles', (await params).slug)
  if (!a) notFound()
  const img = mediaUrl(a.imageUne, 'grande')
  const pj = (a.piecesJointes || []).filter((m) => typeof m === 'object' && m)
  return (
    <article className="article">
      <header className="article__entete">
        <p className="meta">
          <time dateTime={a.datePublication}>{formatDate(a.datePublication)}</time>
          {a._status === 'draft' && <span className="badge">Brouillon</span>}
        </p>
        <h1>{a.titre}</h1>
        <Categories cats={a.categories} />
      </header>
      {img && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          className="article__une"
          src={img}
          alt={typeof a.imageUne === 'object' ? a.imageUne?.alt || '' : ''}
        />
      )}
      <RichText data={a.contenu} />
      {pj.length > 0 && (
        <section className="pieces-jointes" aria-labelledby="pj">
          <h2 id="pj">Documents à télécharger</h2>
          {pj.map((m) => (
            <PdfDoc key={typeof m === 'object' ? m.id : m} doc={m} affichage="lien" />
          ))}
        </section>
      )}
    </article>
  )
}
