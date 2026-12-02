import Link from 'next/link'
import React from 'react'

export default function NotFound() {
  return (
    <div className="introuvable">
      <h1>Page introuvable</h1>
      <p>Cette page n’existe pas ou a été déplacée lors du changement de site.</p>
      <form action="/recherche" role="search" className="recherche">
        <label htmlFor="q404">Chercher sur le site</label>
        <div className="recherche__ligne">
          <input id="q404" name="q" type="search" />
          <button className="bouton" type="submit">
            Rechercher
          </button>
        </div>
      </form>
      <p>
        <Link href="/">← Retour à l’accueil</Link>
      </p>
    </div>
  )
}
