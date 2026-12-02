/**
 * Étape 5 — Import du contenu Wifeo dans Payload, par l'API REST (comme une saisie dans l'admin).
 *
 *   npm run import                    # crée ce qui manque (relançable sans doublon)
 *   npm run import -- --mettre-a-jour # réécrit aussi les contenus déjà importés (écrase les retouches !)
 *
 * Variables lues dans .env : ADMIN_EMAIL, ADMIN_PASSWORD, IMPORT_URL (défaut : NEXT_PUBLIC_SERVER_URL
 * ou http://localhost:3000). Clé d'unicité : le champ « ancienneUrl ».
 */
import 'dotenv/config'
import { readFileSync, existsSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { htmlToLexical } from './lexical'

const ROOT = path.resolve(import.meta.dirname, '../..')
const BASE = (process.env.IMPORT_URL || process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000').replace(/\/$/, '')
const MAJ = process.argv.includes('--mettre-a-jour')
const OLD = 'http://katstein.wifeo.com/'

type Contenu = {
  id: string
  type: 'article' | 'page'
  titre: string
  slug: string
  ancienneUrl: string
  source: { page: string; bloc: number | null; ordreFil?: number }
  date?: string
  categories?: string[]
  html: string
  images: string[]
  documents: string[]
  aVerifier: boolean
  raisons: string[]
  note?: string
}
type Data = {
  categories: { nom: string; slug: string; parent: string | null; description?: string | null }[]
  navigation: Record<string, unknown>[]
  accueil: {
    bandeau: { titre: string; texte: string; image: string | null; bouton: { libelle: string; page: string } }
    derniersArticles: { titre: string; nombre: number }
  }
  contenus: Contenu[]
}

const data: Data = JSON.parse(readFileSync(path.join(ROOT, 'migration/contenus.json'), 'utf8'))
const sitemap = JSON.parse(readFileSync(path.join(ROOT, 'backup/site-map.json'), 'utf8'))
const fichierLocal = new Map<string, string>()
for (const r of sitemap.ressources as { url: string; fichier?: string }[])
  if (r.fichier) fichierLocal.set(r.url, path.join(ROOT, 'backup', r.fichier))

const rapport = {
  debut: new Date().toISOString(),
  cible: BASE,
  medias: { crees: 0, existants: 0, manquants: [] as string[] },
  categories: { creees: 0, existantes: 0 },
  articles: { crees: 0, misAJour: 0, existants: 0, completes: 0 },
  pages: { creees: 0, misesAJour: 0, existantes: 0 },
  aVerifier: 0,
  erreurs: [] as string[],
  avertissements: [] as string[],
}

// ------------------------------------------------------------------ API
let token = ''
async function api(method: string, p: string, body?: unknown) {
  const res = await fetch(BASE + '/api' + p, {
    method,
    headers: { Authorization: `JWT ${token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  })
  const json = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(`${method} ${p} → HTTP ${res.status} ${JSON.stringify(json).slice(0, 400)}`)
  return json
}
const q = (field: string, value: string) => `where[${field}][equals]=${encodeURIComponent(value)}`

async function findOne(collection: string, field: string, value: string) {
  const r = await api('GET', `/${collection}?${q(field, value)}&limit=1&depth=0&draft=true`)
  return r.docs?.[0] ?? null
}

// ------------------------------------------------------------------ médias
const mediaCache = new Map<string, { id: number; url: string; isImage: boolean } | null>()
const relatif = (u: string) => u.replace(/^https?:\/\/[^/]+/, '')

const MIME: Record<string, string> = {
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  odt: 'application/vnd.oasis.opendocument.text',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  gif: 'image/gif',
  webp: 'image/webp',
  svg: 'image/svg+xml',
  bmp: 'image/bmp',
}
const mimeType = (nom: string) => MIME[nom.split('.').pop()!.toLowerCase()] || 'application/octet-stream'

function cleMedia(u: string): string | null {
  const m = u.match(/^https?:\/\/katstein\.wifeo\.com\/((?:images|documents)\/.+)$/)
  return m ? decodeURIComponent(m[1].split('#')[0].split('?')[0]) : null
}

async function media(oldUrl: string, alt = '') {
  const cle = cleMedia(oldUrl)
  if (!cle) return null
  if (mediaCache.has(cle)) return mediaCache.get(cle)!
  let doc = await findOne('media', 'ancienneUrl', cle)
  if (doc) {
    rapport.medias.existants++
  } else {
    const direct = path.join(ROOT, 'backup/site', cle)
    const fichier = existsSync(direct) ? direct : (fichierLocal.get(OLD + cle) ?? fichierLocal.get(oldUrl))
    if (!fichier || !existsSync(fichier)) {
      rapport.medias.manquants.push(cle)
      mediaCache.set(cle, null)
      return null
    }
    const form = new FormData()
    const nom = path.basename(cle)
    form.append('file', new Blob([readFileSync(fichier)], { type: mimeType(nom) }), nom)
    form.append('_payload', JSON.stringify({ alt: alt.slice(0, 200), ancienneUrl: cle }))
    const res = await fetch(BASE + '/api/media', {
      method: 'POST',
      headers: { Authorization: `JWT ${token}` },
      body: form,
    })
    const json = await res.json().catch(() => ({}))
    if (!res.ok) {
      rapport.erreurs.push(`média ${cle} : HTTP ${res.status} ${JSON.stringify(json).slice(0, 200)}`)
      mediaCache.set(cle, null)
      return null
    }
    doc = json.doc
    rapport.medias.crees++
  }
  const v = { id: doc.id, url: relatif(doc.url), isImage: String(doc.mimeType || '').startsWith('image/') }
  mediaCache.set(cle, v)
  return v
}

// ------------------------------------------------------------------ liens
const nouvellesUrls = new Map<string, string>()
for (const c of data.contenus) {
  if (c.source.bloc !== null) continue
  nouvellesUrls.set(c.ancienneUrl, c.type === 'page' ? `/${c.slug}` : `/articles/${c.slug}`)
}
for (const p of ['index.php', 'page-2.php', 'page-3.php', 'page-4.php']) nouvellesUrls.set(p, '/')

function rewriteLink(href: string): string {
  if (!href) return ''
  if (href.startsWith('mailto:') || href.startsWith('tel:')) return href
  const m = href.match(/^https?:\/\/katstein\.wifeo\.com\/?(.*)$/)
  if (!m) return href
  const chemin = decodeURIComponent(m[1].split('#')[0].split('?')[0]) || 'index.php'
  if (/^(images|documents)\//.test(chemin)) {
    const cached = mediaCache.get(chemin)
    return cached ? cached.url : `/${chemin}` // sinon la redirection 301 prendra le relais
  }
  return nouvellesUrls.get(chemin) ?? `/${chemin}`
}

function mediasDuHtml(html: string): string[] {
  const out = new Set<string>()
  for (const m of html.matchAll(/(?:src|href|data-lien)="(https?:\/\/katstein\.wifeo\.com\/(?:images|documents)\/[^"]+)"/g))
    out.add(m[1].replace(/&amp;/g, '&'))
  return [...out]
}

// ------------------------------------------------------------------ import
async function main() {
  const login = await fetch(BASE + '/api/users/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD }),
  })
  const lj = await login.json()
  if (!lj.token) throw new Error(`Connexion admin impossible sur ${BASE} : ${JSON.stringify(lj)}`)
  token = lj.token
  console.log(`Connecté à ${BASE}${MAJ ? ' (mode mise à jour)' : ''}`)

  // 1. Catégories (parents d'abord)
  const catIds = new Map<string, number>()
  const restantes = [...data.categories]
  while (restantes.length) {
    const idx = restantes.findIndex((c) => !c.parent || catIds.has(c.parent))
    const c = restantes.splice(idx === -1 ? 0 : idx, 1)[0]
    let doc = await findOne('categories', 'slug', c.slug)
    const body = {
      nom: c.nom,
      slug: c.slug,
      description: c.description || undefined,
      parent: c.parent ? catIds.get(c.parent) : undefined,
    }
    if (!doc) {
      doc = (await api('POST', '/categories', body)).doc
      rapport.categories.creees++
    } else {
      if (MAJ) await api('PATCH', `/categories/${doc.id}`, body)
      rapport.categories.existantes++
    }
    catIds.set(c.nom, doc.id)
  }
  console.log(`Catégories : ${catIds.size}`)

  // 2. Médias (tous ceux référencés, y compris ceux seulement liés)
  const tous = new Set<string>()
  for (const c of data.contenus) for (const u of [...c.images, ...c.documents, ...mediasDuHtml(c.html)]) tous.add(u)
  let n = 0
  for (const u of tous) {
    const c = data.contenus.find((x) => x.images.includes(u))
    await media(u, c ? c.titre : '')
    if (++n % 50 === 0) console.log(`  médias : ${n}/${tous.size}`)
  }
  console.log(`Médias : ${rapport.medias.crees} créés, ${rapport.medias.existants} déjà là, ${rapport.medias.manquants.length} manquants`)

  // 3. Articles et pages
  // État du précédent import : permet de compléter plus tard les contenus importés sans certaines
  // images (fichiers indisponibles sur Wifeo), s'ils n'ont pas été retouchés depuis dans l'admin.
  const ETAT = path.join(ROOT, 'migration/etat-import.json')
  const etat: Record<string, { id: number; updatedAt: string; manquants: number }> = existsSync(ETAT)
    ? JSON.parse(readFileSync(ETAT, 'utf8'))
    : {}
  const docIds = new Map<string, { collection: string; id: number }>()
  for (const c of data.contenus) {
    const warnings: string[] = []
    try {
      const contenu = htmlToLexical(c.html, (u) => mediaCache.get(cleMedia(u) || '') ?? null, rewriteLink, warnings)
      const collection = c.type === 'page' ? 'pages' : 'articles'
      const existant = await findOne(collection, 'ancienneUrl', c.ancienneUrl)
      const pjRes = await Promise.all(c.documents.map((d) => media(d)))
      const pj = pjRes.filter(Boolean).map((m) => m!.id)
      const manquants = warnings.length + pjRes.filter((m) => !m).length
      let body: Record<string, unknown> = {
        titre: c.titre,
        slug: c.slug,
        contenu,
        ancienneUrl: c.ancienneUrl,
        _status: 'published',
      }
      if (c.type === 'article') {
        // date d'origine ; pour le fil de l'accueil, l'heure conserve l'ordre d'affichage d'origine
        const d = new Date(`${c.date}T12:00:00Z`)
        if (c.source.ordreFil) d.setUTCMinutes(d.getUTCMinutes() - c.source.ordreFil)
        body = {
          ...body,
          datePublication: d.toISOString(),
          categories: (c.categories || []).map((nom) => catIds.get(nom)).filter(Boolean),
          piecesJointes: [...new Set(pj)],
          aVerifier: c.aVerifier,
          noteVerification: [...c.raisons, ...(c.note ? [c.note] : [])].join('\n') || undefined,
        }
      }
      let doc
      if (!existant) {
        doc = (await api('POST', `/${collection}`, body)).doc
        if (c.type === 'page') rapport.pages.creees++
        else rapport.articles.crees++
      } else if (MAJ) {
        doc = (await api('PATCH', `/${collection}/${existant.id}`, body)).doc
        if (c.type === 'page') rapport.pages.misesAJour++
        else rapport.articles.misAJour++
      } else {
        const e = etat[c.ancienneUrl]
        const intact = e && e.id === existant.id && e.updatedAt === existant.updatedAt
        if (intact && e.manquants > manquants) {
          // des fichiers manquants sont désormais disponibles et personne n'a modifié le contenu
          doc = (await api('PATCH', `/${collection}/${existant.id}`, body)).doc
          rapport.articles.completes++
        } else {
          doc = existant
          if (c.type === 'page') rapport.pages.existantes++
          else rapport.articles.existants++
          if (e && !intact) etat[c.ancienneUrl] = { ...e, manquants: 0 } // retouché : on n'y touche plus
        }
      }
      if (!etat[c.ancienneUrl] || doc !== existant) {
        etat[c.ancienneUrl] = { id: doc.id, updatedAt: doc.updatedAt, manquants }
      }
      docIds.set(c.ancienneUrl, { collection, id: doc.id })
      if (c.aVerifier) rapport.aVerifier++
      for (const w of warnings) rapport.avertissements.push(`${c.id} : ${w}`)
    } catch (e) {
      rapport.erreurs.push(`${c.id} (${c.ancienneUrl}) : ${(e as Error).message}`)
    }
  }
  console.log(`Articles : ${JSON.stringify(rapport.articles)}  Pages : ${JSON.stringify(rapport.pages)}`)

  // 4. Menu (Navigation)
  const nav = await api('GET', '/globals/navigation?depth=0')
  if (!nav.onglets?.length || MAJ) {
    const lien = (o: Record<string, unknown>) => {
      const base: Record<string, unknown> = { libelle: o.libelle, typeLien: o.typeLien }
      if (o.typeLien === 'url') base.url = o.url
      if (o.typeLien === 'categorie') base.categorie = catIds.get(o.categorie as string)
      if (o.typeLien === 'page') base.page = docIds.get(o.page as string)?.id
      if (o.typeLien === 'article') base.article = docIds.get(o.article as string)?.id
      for (const k of ['categorie', 'page', 'article'] as const)
        if (o.typeLien === k && !base[k]) {
          rapport.avertissements.push(`menu : cible introuvable pour « ${o.libelle} »`)
          base.typeLien = 'aucun'
        }
      return base
    }
    const onglets = data.navigation.map((o) => ({
      ...lien(o),
      sousOnglets: ((o.sousOnglets as Record<string, unknown>[]) || [])
        .map(lien)
        .filter((s) => s.typeLien !== 'aucun'),
    }))
    await api('POST', '/globals/navigation', { onglets })
    console.log(`Menu : ${onglets.length} onglets`)
  } else console.log('Menu : déjà rempli, conservé')

  // 5. Accueil par défaut
  const accueil = await api('GET', '/globals/accueil?depth=0&draft=true')
  if (!accueil.blocs?.length || MAJ) {
    const b = data.accueil.bandeau
    const img = b.image ? await media(b.image, 'Une du journal Égalité') : null
    await api('POST', '/globals/accueil', {
      _status: 'published',
      blocs: [
        {
          blockType: 'bandeau',
          titre: b.titre,
          texte: b.texte,
          image: img?.id,
          couleur: 'violet',
          bouton: { libelle: b.bouton.libelle, typeLien: 'page', page: docIds.get(b.bouton.page)?.id },
        },
        { blockType: 'articlesUne', titre: 'À la une', inclureEpingles: true, articles: [] },
        {
          blockType: 'derniersArticles',
          titre: data.accueil.derniersArticles.titre,
          nombre: data.accueil.derniersArticles.nombre,
          affichage: 'complet',
          lienTous: true,
        },
      ],
    })
    console.log('Accueil : initialisé (bandeau + derniers articles)')
  } else console.log('Accueil : déjà organisé, conservé')

  // 6. Paramètres (logo, Facebook, coordonnées) — seulement s'ils sont vides
  const p = await api('GET', '/globals/parametres?depth=0')
  if (!p.logo || MAJ) {
    const logo = await media(OLD + 'images/l/log/logoSite.png', 'Logo de l’Organisation de Femmes Égalité')
    const adresses = data.contenus.find((c) => c.ancienneUrl === 'adresses-des-comits.php')
    const email = adresses?.html.match(/[\w.+-]+@[\w-]+\.[\w.]+/)?.[0]
    await api('POST', '/globals/parametres', {
      nomSite: p.nomSite || 'Organisation de Femmes Égalité',
      slogan: p.slogan || 'Pour l’Émancipation et le Progrès Social',
      logo: logo?.id,
      reseaux: p.reseaux?.length
        ? p.reseaux
        : [{ reseau: 'facebook', url: 'https://www.facebook.com/organisation.femmes.egalite/' }],
      coordonnees: {
        email: p.coordonnees?.email || email,
        adresse: p.coordonnees?.adresse || 'Organisation de Femmes Égalité\n21 ter rue Voltaire\n75011 Paris',
      },
    })
    console.log('Paramètres : logo, Facebook et coordonnées renseignés')
  }

  writeFileSync(ETAT, JSON.stringify(etat, null, 2))
  rapport.medias.manquants = [...new Set(rapport.medias.manquants)].sort()
  const fin = { ...rapport, fin: new Date().toISOString() }
  writeFileSync(path.join(ROOT, 'migration/rapport-import.json'), JSON.stringify(fin, null, 2))
  console.log('\n===== Rapport d’import =====')
  console.log(`Catégories : ${rapport.categories.creees} créées, ${rapport.categories.existantes} existantes`)
  console.log(`Articles   : ${rapport.articles.crees} créés, ${rapport.articles.misAJour} mis à jour, ${rapport.articles.existants} déjà présents, ${rapport.articles.completes} complétés (images retrouvées)`)
  console.log(`Pages      : ${rapport.pages.creees} créées, ${rapport.pages.misesAJour} mises à jour, ${rapport.pages.existantes} déjà présentes`)
  console.log(`Médias     : ${rapport.medias.crees} envoyés, ${rapport.medias.existants} déjà présents, ${rapport.medias.manquants.length} manquants`)
  console.log(`À vérifier : ${rapport.aVerifier} articles`)
  console.log(`Erreurs    : ${rapport.erreurs.length}`)
  for (const e of rapport.erreurs.slice(0, 20)) console.log('  - ' + e)
  console.log(`Détail complet : migration/rapport-import.json`)
  process.exit(rapport.erreurs.length ? 1 : 0)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
