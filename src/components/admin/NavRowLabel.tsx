'use client'
import { useRowLabel } from '@payloadcms/ui'

/** Affiche le texte de l'onglet au lieu de « Onglet 01 » dans la liste repliée. */
export const NavRowLabel = () => {
  const { data, rowNumber } = useRowLabel<{ libelle?: string; sousOnglets?: unknown[] }>()
  const n = data?.sousOnglets?.length
  return (
    <span>
      {data?.libelle || `Onglet ${(rowNumber ?? 0) + 1}`}
      {n ? ` — ${n} sous-onglet${n > 1 ? 's' : ''}` : ''}
    </span>
  )
}
