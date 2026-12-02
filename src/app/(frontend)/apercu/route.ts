import { draftMode, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getPayloadClient } from '@/lib/data'

/** Active la prévisualisation (brouillons visibles) pour une personne connectée à l'admin. */
export async function GET(request: Request) {
  const url = new URL(request.url)
  const chemin = url.searchParams.get('chemin') || '/'
  const cible = chemin.startsWith('/') && !chemin.startsWith('//') ? chemin : '/'

  const payload = await getPayloadClient()
  const { user } = await payload.auth({ headers: await headers() })
  if (!user) {
    return new Response('Connectez-vous à l’administration pour prévisualiser.', { status: 403 })
  }
  ;(await draftMode()).enable()
  redirect(cible)
}
