import { DefaultTemplate } from '@payloadcms/next/templates'
import { Gutter } from '@payloadcms/ui'
import { existsSync, readFileSync } from 'fs'
import { marked } from 'marked'
import { redirect } from 'next/navigation'
import path from 'path'
import type { AdminViewServerProps } from 'payload'
import React from 'react'

/** Onglets du guide. `adminSeulement` : documentation technique réservée à l'administratrice. */
const ONGLETS = [
  { cle: 'editrice', titre: '📖 Guide de l’éditrice', fichier: 'GUIDE-EDITRICE.md', adminSeulement: false },
  { cle: 'technique', titre: '🛠️ Documentation technique', fichier: 'README.md', adminSeulement: true },
  { cle: 'decisions', titre: '🧭 Choix de la migration', fichier: 'DECISIONS.md', adminSeulement: true },
] as const

const LIENS_MD: Record<string, string> = {
  'GUIDE-EDITRICE.md': '?onglet=editrice',
  'README.md': '?onglet=technique',
  'DECISIONS.md': '?onglet=decisions',
}

/** Identifiant d'ancre façon GitHub, pour que les sommaires des fichiers Markdown fonctionnent. */
function ancre(texte: string) {
  return texte
    .replace(/<[^>]+>/g, '')
    .replace(/&[a-z#0-9]+;/gi, (e) => ({ '&amp;': '&', '&laquo;': '«', '&raquo;': '»', '&#39;': "'" })[e] ?? '')
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .replace(/\s/g, '-')
}

function lireMarkdown(fichier: string): string {
  for (const dir of [path.join(process.cwd(), 'docs'), process.cwd()]) {
    const p = path.join(dir, fichier)
    if (existsSync(p)) return readFileSync(p, 'utf8')
  }
  return `*Le fichier ${fichier} est introuvable.*`
}

function rendre(md: string): string {
  let html = marked.parse(md, { async: false, gfm: true }) as string
  html = html.replace(/<h([1-4])>(.*?)<\/h\1>/g, (_, n, inner) => `<h${n} id="${ancre(inner)}">${inner}</h${n}>`)
  for (const [f, q] of Object.entries(LIENS_MD)) html = html.replaceAll(`href="${f}"`, `href="${q}"`)
  return html
}

export async function GuideView({ initPageResult, params, searchParams }: AdminViewServerProps) {
  const { req, permissions, visibleEntities, locale } = initPageResult
  if (!req.user) redirect('/admin/login?redirect=%2Fadmin%2Fguide')
  const estAdmin = (req.user as { role?: string }).role === 'admin'
  const onglets = ONGLETS.filter((o) => estAdmin || !o.adminSeulement)
  const demande = (searchParams?.onglet as string) || 'editrice'
  const actif = onglets.find((o) => o.cle === demande) ?? onglets[0]
  const html = rendre(lireMarkdown(actif.fichier))

  return (
    <DefaultTemplate
      i18n={req.i18n}
      locale={locale}
      params={params}
      payload={req.payload}
      permissions={permissions}
      req={req}
      searchParams={searchParams}
      user={req.user || undefined}
      visibleEntities={visibleEntities}
    >
      <Gutter>
        <div className="guide">
          <h1 className="guide__titre">Guide</h1>
          {onglets.length > 1 && (
            <nav className="guide__onglets" aria-label="Parties du guide">
              {onglets.map((o) => (
                <a
                  key={o.cle}
                  href={`?onglet=${o.cle}`}
                  aria-current={o.cle === actif.cle ? 'page' : undefined}
                  className={o.cle === actif.cle ? 'est-actif' : undefined}
                >
                  {o.titre}
                </a>
              ))}
            </nav>
          )}
          <article className="guide-md" dangerouslySetInnerHTML={{ __html: html }} />
        </div>
      </Gutter>
    </DefaultTemplate>
  )
}
