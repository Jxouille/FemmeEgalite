import React from 'react'
import { BlocsAccueil } from '@/components/BlocsAccueil'
import { getAccueil, getParametres } from '@/lib/data'

export default async function Accueil() {
  const [accueil, p] = await Promise.all([getAccueil(), getParametres()])
  return (
    <>
      <h1 className="sr-only">{p.nomSite} — Accueil</h1>
      {accueil.blocs?.length ? (
        <BlocsAccueil blocs={accueil.blocs} />
      ) : (
        <p>Le site est en cours de préparation.</p>
      )}
    </>
  )
}
