/**
 * Conversion du HTML nettoyé (migration/contenus.json) vers le format Lexical de Payload.
 * Balises gérées : p, h2, h3, ul/ol/li, blockquote, strong, em, a, br, img (→ upload), figure[data-video] (→ bloc vidéo).
 */
import { parse, type HTMLElement, type Node as HNode, NodeType } from 'node-html-parser'
import { randomUUID } from 'node:crypto'

export type MediaResolver = (oldUrl: string) => { id: number; url: string; isImage: boolean } | null
export type LinkRewriter = (href: string) => string

type LNode = Record<string, unknown>
const BOLD = 1
const ITALIC = 2

const text = (t: string, format: number): LNode => ({
  type: 'text',
  text: t,
  format,
  detail: 0,
  mode: 'normal',
  style: '',
  version: 1,
})
const elementBase = { direction: 'ltr', format: '', indent: 0, version: 1 }
const paragraph = (children: LNode[]): LNode => ({
  type: 'paragraph',
  children,
  ...elementBase,
  textFormat: 0,
  textStyle: '',
})

function decodeEntities(s: string) {
  return s
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
}

export function htmlToLexical(
  html: string,
  resolveMedia: MediaResolver,
  rewriteLink: LinkRewriter,
  warnings: string[],
) {
  const root = parse(`<div>${html}</div>`, { comment: false }).firstChild as HTMLElement
  const blocks: LNode[] = []

  function inline(node: HNode, format: number): LNode[] {
    if (node.nodeType === NodeType.TEXT_NODE) {
      const t = decodeEntities(node.rawText).replace(/\s+/g, ' ')
      return t ? [text(t, format)] : []
    }
    if (node.nodeType !== NodeType.ELEMENT_NODE) return []
    const el = node as HTMLElement
    const tag = el.tagName?.toLowerCase()
    const kids = () => el.childNodes.flatMap((c) => inline(c, format))
    switch (tag) {
      case 'br':
        return [{ type: 'linebreak', version: 1 }]
      case 'strong':
      case 'b':
        return el.childNodes.flatMap((c) => inline(c, format | BOLD))
      case 'em':
      case 'i':
        return el.childNodes.flatMap((c) => inline(c, format | ITALIC))
      case 'a': {
        const href = rewriteLink(el.getAttribute('href') || '')
        const children = kids().filter((k) => k.type === 'text' || k.type === 'linebreak')
        if (!href || !children.length) return children
        return [
          {
            type: 'link',
            children,
            ...elementBase,
            version: 3,
            id: randomUUID().replace(/-/g, '').slice(0, 24),
            fields: { linkType: 'custom', newTab: /^https?:/.test(href), url: href },
          },
        ]
      }
      default:
        return kids()
    }
  }

  function trimInline(nodes: LNode[]): LNode[] {
    while (nodes.length && nodes[0].type === 'linebreak') nodes.shift()
    while (nodes.length && nodes[nodes.length - 1].type === 'linebreak') nodes.pop()
    if (nodes[0]?.type === 'text') nodes[0].text = String(nodes[0].text).replace(/^\s+/, '')
    const last = nodes[nodes.length - 1]
    if (last?.type === 'text') last.text = String(last.text).replace(/\s+$/, '')
    return nodes.filter((n) => n.type !== 'text' || n.text !== '')
  }

  for (const child of root.childNodes) {
    if (child.nodeType === NodeType.TEXT_NODE) {
      const t = decodeEntities(child.rawText).trim()
      if (t) blocks.push(paragraph([text(t, 0)]))
      continue
    }
    if (child.nodeType !== NodeType.ELEMENT_NODE) continue
    const el = child as HTMLElement
    const tag = el.tagName.toLowerCase()
    if (tag === 'p') {
      const kids = trimInline(el.childNodes.flatMap((c) => inline(c, 0)))
      if (kids.length) blocks.push(paragraph(kids))
    } else if (tag === 'h2' || tag === 'h3') {
      const kids = trimInline(el.childNodes.flatMap((c) => inline(c, 0)))
      if (kids.length) blocks.push({ type: 'heading', tag, children: kids, ...elementBase })
    } else if (tag === 'blockquote') {
      const kids = trimInline(el.childNodes.flatMap((c) => inline(c, 0)))
      if (kids.length) blocks.push({ type: 'quote', children: kids, ...elementBase })
    } else if (tag === 'ul' || tag === 'ol') {
      const items = el.childNodes
        .filter((c) => c.nodeType === NodeType.ELEMENT_NODE && (c as HTMLElement).tagName === 'LI')
        .map((li, i) => ({
          type: 'listitem',
          value: i + 1,
          children: trimInline(li.childNodes.flatMap((c) => inline(c, 0))),
          ...elementBase,
        }))
      if (items.length)
        blocks.push({
          type: 'list',
          listType: tag === 'ul' ? 'bullet' : 'number',
          start: 1,
          tag,
          children: items,
          ...elementBase,
        })
    } else if (tag === 'img') {
      const src = el.getAttribute('src') || ''
      const m = resolveMedia(src)
      if (!m) {
        warnings.push(`image introuvable : ${src}`)
        continue
      }
      const largeur = Number(el.getAttribute('data-largeur') || 0)
      const taille = largeur && largeur < 300 ? 'petite' : largeur && largeur < 560 ? 'moyenne' : 'grande'
      const lienBrut = el.getAttribute('data-lien')
      const lien = lienBrut ? rewriteLink(lienBrut) : ''
      blocks.push({
        type: 'upload',
        relationTo: 'media',
        value: m.id,
        fields: { taille, ...(lien && lien !== m.url ? { lien } : {}) },
        format: '',
        version: 3,
        id: randomUUID().replace(/-/g, '').slice(0, 24),
      })
    } else if (tag === 'figure' && el.getAttribute('data-video')) {
      blocks.push({
        type: 'block',
        fields: {
          id: randomUUID().replace(/-/g, '').slice(0, 24),
          blockName: '',
          blockType: 'video',
          url: el.getAttribute('data-video'),
        },
        format: '',
        version: 2,
      })
    } else {
      const kids = trimInline(el.childNodes.flatMap((c) => inline(c, 0)))
      if (kids.length) blocks.push(paragraph(kids))
    }
  }

  return {
    root: { type: 'root', children: blocks, direction: 'ltr', format: '', indent: 0, version: 1 },
  }
}
