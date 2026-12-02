import React from 'react'

/** Lien « Guide » ajouté en bas du menu de gauche de l'administration. */
export function GuideNavLink() {
  return (
    <a className="guide-lien-nav" href="/admin/guide">
      <span aria-hidden>📖</span> Guide d’utilisation
    </a>
  )
}
