import React from 'react'

/** Logo de l'association sur la page de connexion de l'administration. */
export function Logo() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo-femmes-egalite.png" alt="" width={72} height={80} />
      <span style={{ fontSize: '1.5rem', fontWeight: 700, lineHeight: 1.2 }}>
        Femmes Égalité
        <br />
        <span style={{ fontSize: '1rem', fontWeight: 400, opacity: 0.75 }}>Administration du site</span>
      </span>
    </div>
  )
}

/** Petit logo en haut à gauche de l'administration. */
export function Icone() {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/logo-femmes-egalite.png" alt="Femmes Égalité" width={26} height={29} />
}
