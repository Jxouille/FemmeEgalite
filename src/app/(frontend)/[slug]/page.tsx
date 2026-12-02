import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import React from 'react'
import { RichText, lexicalToText } from '@/components/RichText'
import { findBySlug } from '@/lib/data'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await findBySlug('pages', (await params).slug)
  if (!p) return {}
  const description = p.resume || lexicalToText(p.contenu, 160)
  return {
    title: p.titre,
    description,
    alternates: { canonical: `/${p.slug}` },
    openGraph: { title: p.titre, description },
  }
}

export default async function PageFixe({ params }: Props) {
  const p = await findBySlug('pages', (await params).slug)
  if (!p) notFound()
  return (
    <article className="article">
      <header className="article__entete">
        <h1>{p.titre}</h1>
        {p._status === 'draft' && <span className="badge">Brouillon</span>}
      </header>
      <RichText data={p.contenu} />
    </article>
  )
}
