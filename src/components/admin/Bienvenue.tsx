import type { ServerProps } from 'payload'
import React from 'react'

/** Encart affiché en haut du tableau de bord de l'administration. */
export async function Bienvenue({ payload, user }: ServerProps) {
  let aVerifier = 0
  let brouillons = 0
  try {
    aVerifier = (
      await payload.count({ collection: 'articles', where: { aVerifier: { equals: true } } })
    ).totalDocs
    brouillons = (
      await payload.count({ collection: 'articles', where: { _status: { equals: 'draft' } } })
    ).totalDocs
  } catch {
    /* base pas encore prête */
  }
  const prenom = (user as { nom?: string } | undefined)?.nom
  const raccourcis: [string, string, string][] = [
    ['✏️', 'Écrire un nouvel article', '/admin/collections/articles/create'],
    [
      '🔎',
      `Articles à vérifier (${aVerifier})`,
      '/admin/collections/articles?where%5BaVerifier%5D%5Bequals%5D=true',
    ],
    ['📝', `Brouillons (${brouillons})`, '/admin/collections/articles?where%5B_status%5D%5Bequals%5D=draft'],
    ['🏠', 'Organiser la page d’accueil', '/admin/globals/accueil'],
    ['🧭', 'Modifier le menu', '/admin/globals/navigation'],
    ['🖼️', 'Ajouter une image ou un PDF', '/admin/collections/media/create'],
    ['📖', 'Lire le guide d’utilisation', '/admin/guide'],
    ['🌐', 'Voir le site', '/'],
  ]
  return (
    <div style={{ marginBottom: '2rem' }}>
      <h2 style={{ marginBottom: '.5rem' }}>Bonjour{prenom ? ` ${prenom}` : ''} 👋</h2>
      <p style={{ marginBottom: '1rem', opacity: 0.8 }}>
        Que voulez-vous faire ? En cas de doute, ouvrez le <a href="/admin/guide">📖 guide d’utilisation</a>.
      </p>
      <div
        style={{
          display: 'grid',
          gap: '.75rem',
          gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
        }}
      >
        {raccourcis.map(([icone, texte, href]) => (
          <a
            key={href}
            href={href}
            target={href === '/' ? '_blank' : undefined}
            rel="noreferrer"
            style={{
              border: '1px solid var(--theme-elevation-150)',
              borderRadius: 8,
              padding: '1rem',
              textDecoration: 'none',
              display: 'flex',
              gap: '.6rem',
              alignItems: 'center',
              fontWeight: 600,
              background: 'var(--theme-elevation-50)',
            }}
          >
            <span aria-hidden style={{ fontSize: '1.4rem' }}>
              {icone}
            </span>
            {texte}
          </a>
        ))}
      </div>
    </div>
  )
}
