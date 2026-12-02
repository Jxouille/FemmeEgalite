import type { Payload } from 'payload'

/**
 * L'enregistrement automatique crée un brouillon dès qu'on ouvre « Créer » (article ou page),
 * même si l'on repart sans rien écrire. Ce nettoyage supprime ces brouillons vides :
 * sans titre, jamais publiés, et créés il y a plus d'une heure.
 */
export async function supprimerBrouillonsVides(payload: Payload): Promise<number> {
  const limite = new Date(Date.now() - 60 * 60 * 1000).toISOString()
  let total = 0
  for (const collection of ['articles', 'pages'] as const) {
    const res = await payload.find({
      collection,
      draft: true,
      overrideAccess: true,
      depth: 0,
      limit: 200,
      where: {
        and: [
          { _status: { equals: 'draft' } },
          { createdAt: { less_than: limite } },
          { or: [{ titre: { exists: false } }, { titre: { equals: '' } }] },
        ],
      },
    })
    for (const doc of res.docs) {
      await payload.delete({ collection, id: doc.id, overrideAccess: true })
      total++
    }
  }
  if (total) payload.logger.info(`Nettoyage : ${total} brouillon(s) vide(s) supprimé(s)`)
  return total
}

export function planifierNettoyage(payload: Payload) {
  const run = () => supprimerBrouillonsVides(payload).catch((e) => payload.logger.error(e))
  setTimeout(run, 60_000)
  setInterval(run, 60 * 60 * 1000).unref?.()
}
