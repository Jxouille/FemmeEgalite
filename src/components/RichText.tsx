import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'
import {
  type JSXConvertersFunction,
  LinkJSXConverter,
  RichText as LexicalRichText,
} from '@payloadcms/richtext-lexical/react'
import React from 'react'
import type { Media } from '@/payload-types'
import { publicPath } from '@/utilities/preview'

/** Transforme une adresse YouTube/Vimeo/Dailymotion en adresse intégrable. */
export function embedUrl(url: string): string | null {
  try {
    const u = new URL(url)
    const host = u.hostname.replace(/^www\./, '')
    if (host === 'youtu.be') return `https://www.youtube-nocookie.com/embed/${u.pathname.slice(1)}`
    if (host.endsWith('youtube.com') || host.endsWith('youtube-nocookie.com')) {
      if (u.pathname.startsWith('/embed/'))
        return `https://www.youtube-nocookie.com${u.pathname}`
      const v = u.searchParams.get('v')
      if (v) return `https://www.youtube-nocookie.com/embed/${v}`
      if (u.pathname.startsWith('/shorts/'))
        return `https://www.youtube-nocookie.com/embed/${u.pathname.split('/')[2]}`
    }
    if (host === 'vimeo.com') return `https://player.vimeo.com/video/${u.pathname.split('/')[1]}`
    if (host.endsWith('dailymotion.com') && u.pathname.startsWith('/video/'))
      return `https://www.dailymotion.com/embed/video/${u.pathname.split('/')[2]}`
    if (host === 'player.vimeo.com' || host.endsWith('dailymotion.com')) return url
  } catch {
    /* adresse invalide */
  }
  return null
}

export function Video({ url, legende }: { url: string; legende?: string | null }) {
  const src = embedUrl(url)
  if (!src)
    return (
      <p>
        <a href={url}>Voir la vidéo</a>
      </p>
    )
  return (
    <figure className="video">
      <div className="video__ratio">
        <iframe
          src={src}
          title={legende || 'Vidéo'}
          loading="lazy"
          allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          allowFullScreen
        />
      </div>
      {legende && <figcaption>{legende}</figcaption>}
    </figure>
  )
}

export function PdfDoc({
  doc,
  affichage,
  titre,
}: {
  doc: Media | number | null | undefined
  affichage?: string | null
  titre?: string | null
}) {
  if (!doc || typeof doc !== 'object' || !doc.url) return null
  const label = titre || doc.alt || doc.filename || 'Document PDF'
  return (
    <div className="pdf">
      {affichage === 'integre' && (
        <object data={doc.url} type="application/pdf" className="pdf__frame" aria-label={label}>
          <p>Votre navigateur ne peut pas afficher le PDF ici.</p>
        </object>
      )}
      <a className="bouton bouton--secondaire" href={doc.url} target="_blank" rel="noreferrer">
        📄 {label} <span className="sr-only">(PDF, nouvel onglet)</span>
      </a>
    </div>
  )
}

function ImageUpload({ value, fields }: { value: Media; fields?: { taille?: string; lien?: string } }) {
  const taille = fields?.taille || 'moyenne'
  const src =
    (taille === 'petite' ? value.sizes?.vignette?.url : null) ||
    (taille === 'moyenne' ? value.sizes?.moyenne?.url : null) ||
    value.sizes?.grande?.url ||
    value.url!
  const href = fields?.lien || value.url!
  return (
    <figure className={`image image--${taille}`}>
      <a href={href} target={fields?.lien ? '_blank' : undefined} rel="noreferrer">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={value.alt || ''}
          width={value.width ?? undefined}
          height={value.height ?? undefined}
          loading="lazy"
        />
      </a>
      {value.legende && <figcaption>{value.legende}</figcaption>}
    </figure>
  )
}

const converters: JSXConvertersFunction = ({ defaultConverters }) => ({
  ...defaultConverters,
  ...LinkJSXConverter({
    internalDocToHref: ({ linkNode }) => {
      const doc = linkNode.fields.doc
      if (!doc || typeof doc.value !== 'object') return '#'
      const v = doc.value as { slug?: string }
      return publicPath(doc.relationTo as 'articles' | 'pages' | 'categories', v.slug)
    },
  }),
  upload: ({ node }) => {
    const value = node.value as Media
    if (!value || typeof value !== 'object' || !value.url) return null
    const fields = node.fields as { taille?: string; lien?: string } | undefined
    if (value.mimeType?.startsWith('image/')) return <ImageUpload value={value} fields={fields} />
    return <PdfDoc doc={value} affichage="lien" />
  },
  blocks: {
    video: ({ node }: { node: { fields: { url: string; legende?: string } } }) => (
      <Video url={node.fields.url} legende={node.fields.legende} />
    ),
    pdf: ({
      node,
    }: {
      node: { fields: { document: Media | number; affichage?: string; titre?: string } }
    }) => (
      <PdfDoc doc={node.fields.document} affichage={node.fields.affichage} titre={node.fields.titre} />
    ),
  },
})

export function RichText({ data, className }: { data?: unknown; className?: string }) {
  if (!data || typeof data !== 'object') return null
  return (
    <LexicalRichText
      className={`prose ${className ?? ''}`}
      converters={converters}
      data={data as SerializedEditorState}
    />
  )
}

/** Texte brut d'un contenu Lexical (résumés, recherche, Open Graph). */
export function lexicalToText(data: unknown, max = 220): string {
  const out: string[] = []
  const walk = (n: { text?: string; children?: unknown[]; type?: string }) => {
    if (out.join(' ').length > max * 2) return
    if (typeof n.text === 'string') out.push(n.text)
    if (Array.isArray(n.children)) n.children.forEach((c) => walk(c as typeof n))
  }
  const root = (data as { root?: { children?: unknown[] } })?.root
  if (root) walk(root as never)
  const txt = out.join(' ').replace(/\s+/g, ' ').trim()
  return txt.length > max ? txt.slice(0, max).replace(/\s+\S*$/, '') + '…' : txt
}
