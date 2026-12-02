/** URL publique d'un contenu (utilisée par le site, la prévisualisation et le sitemap). */
export function publicPath(collection: 'articles' | 'pages' | 'categories', slug?: string | null) {
  if (!slug) return '/'
  if (collection === 'articles') return `/articles/${slug}`
  if (collection === 'categories') return `/categorie/${slug}`
  return `/${slug}`
}

/** Adresse de la route de prévisualisation : active le mode brouillon puis affiche la page. */
export function previewUrl(collection: 'articles' | 'pages' | 'accueil', slug?: string | null) {
  const target = collection === 'accueil' ? '/' : publicPath(collection, slug)
  const base = process.env.NEXT_PUBLIC_SERVER_URL || ''
  return `${base}/apercu?chemin=${encodeURIComponent(target)}`
}
