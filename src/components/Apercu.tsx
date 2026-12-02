'use client'
import { RefreshRouteOnSave } from '@payloadcms/live-preview-react'
import { useRouter } from 'next/navigation'
import React from 'react'

/** En mode aperçu : bandeau d'avertissement + rafraîchissement automatique pendant la saisie. */
export function Apercu() {
  const router = useRouter()
  return (
    <>
      <RefreshRouteOnSave
        refresh={() => router.refresh()}
        serverURL={typeof window !== 'undefined' ? window.location.origin : ''}
      />
      <div className="apercu-bandeau" role="status">
        Mode aperçu : vous voyez aussi les brouillons non publiés.{' '}
        <a href="/apercu/quitter">Quitter l’aperçu</a>
      </div>
    </>
  )
}
