import { getPayloadClient } from '@/lib/data'
import { publicPath } from '@/utilities/preview'

/**
 * Redirections 301 des anciennes adresses Wifeo (« notre-plate-forme.php »…) vers les nouvelles.
 * next.config.ts réécrit toute adresse en « .php » vers cette route.
 */
export async function GET(request: Request, { params }: { params: Promise<{ ancien: string[] }> }) {
  const nom = decodeURIComponent((await params).ancien.join('/')).replace(/^\/+/, '')
  const origin = process.env.NEXT_PUBLIC_SERVER_URL || new URL(request.url).origin
  const redirige = (chemin: string) =>
    new Response(null, { status: 301, headers: { Location: new URL(chemin, origin).toString() } })

  if (nom === 'index.php' || /^page-\d+\.php$/.test(nom)) return redirige('/')

  const payload = await getPayloadClient()
  if (/^(images|documents)\//.test(nom)) {
    const res = await payload.find({
      collection: 'media',
      where: { ancienneUrl: { equals: nom } },
      limit: 1,
      depth: 0,
    })
    const url = res.docs[0]?.url
    return url ? redirige(url) : new Response('Fichier introuvable', { status: 404 })
  }
  for (const collection of ['pages', 'articles', 'categories'] as const) {
    const res = await payload.find({
      collection,
      where: { ancienneUrl: { equals: nom } },
      limit: 1,
      depth: 0,
    })
    const doc = res.docs[0] as { slug?: string } | undefined
    if (doc?.slug) return redirige(publicPath(collection, doc.slug))
  }
  return redirige(`/recherche?q=${encodeURIComponent(nom.replace(/\.php$/, '').replace(/-/g, ' '))}`)
}
