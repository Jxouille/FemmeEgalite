#!/usr/bin/env node
/**
 * Copie navigable (non fonctionnelle) de l'administration, pour la démo GitHub Pages.
 * Un navigateur sans fenêtre se connecte avec le compte ÉDITRICE, ouvre les principaux écrans et en
 * enregistre le rendu exact (HTML + CSS). Les liens entre écrans copiés fonctionnent ; rien ne s'enregistre.
 *
 * Usage : node --env-file=.env scripts/static/admin-demo.mjs [--source http://localhost:3000] [--base /FemmeEgalite]
 * (à lancer APRÈS scripts/static/export.py, qui prépare build/static)
 */
import { chromium } from 'playwright'
import { mkdirSync, writeFileSync, existsSync } from 'node:fs'
import path from 'node:path'

const arg = (n, d) => {
  const i = process.argv.indexOf(n)
  return i > -1 ? process.argv[i + 1] : d
}
const SRC = arg('--source', 'http://localhost:3000').replace(/\/$/, '')
const BASE = arg('--base', '/FemmeEgalite').replace(/\/$/, '')
const OUT = path.resolve(arg('--out', 'build/static'))
const DEMO = 'admin-demo'

// --- trouver des documents représentatifs à ouvrir
async function api(p) {
  const r = await fetch(SRC + '/api' + p)
  return r.json()
}
const pick = async (coll, where) => (await api(`/${coll}?limit=1&depth=0${where ? '&' + where : ''}`)).docs?.[0]
const articleImage =
  (await pick('articles', 'where[slug][equals]=egalite-n-107-est-sorti')) || (await pick('articles'))
const articleAVerifier = await pick('articles', 'where[aVerifier][equals]=true&sort=-datePublication')
const page = (await pick('pages', 'where[slug][equals]=nos-permanences')) || (await pick('pages'))
const categorie = (await pick('categories', 'where[slug][equals]=palestine')) || (await pick('categories'))
const media = await pick('media', 'where[mimeType][like]=image')

/** Écrans copiés : [chemin admin (avec ?requête éventuelle), dossier de sortie, action avant capture] */
const ECRANS = [
  ['/admin', ''],
  ['/admin/collections/articles', 'articles'],
  ['/admin/collections/articles?where%5BaVerifier%5D%5Bequals%5D=true', 'articles-a-verifier'],
  ['/admin/collections/articles?where%5B_status%5D%5Bequals%5D=draft', 'brouillons'],
  ['/admin/collections/articles/create', 'articles/nouveau'],
  articleImage && [`/admin/collections/articles/${articleImage.id}`, `articles/${articleImage.id}`],
  articleImage && [`/admin/collections/articles/${articleImage.id}/preview`, `articles/${articleImage.id}/apercu`],
  articleImage && [`/admin/collections/articles/${articleImage.id}/versions`, `articles/${articleImage.id}/versions`],
  articleAVerifier && [`/admin/collections/articles/${articleAVerifier.id}`, `articles/${articleAVerifier.id}`],
  ['/admin/collections/pages', 'pages'],
  page && [`/admin/collections/pages/${page.id}`, `pages/${page.id}`],
  ['/admin/collections/categories', 'categories'],
  ['/admin/collections/categories/create', 'categories/nouvelle'],
  categorie && [`/admin/collections/categories/${categorie.id}`, `categories/${categorie.id}`],
  ['/admin/collections/media', 'medias'],
  ['/admin/collections/media/create', 'medias/nouveau'],
  media && [`/admin/collections/media/${media.id}`, `medias/${media.id}`],
  ['/admin/globals/navigation', 'menu', 'deplier'],
  ['/admin/globals/accueil', 'accueil', 'deplier'],
  ['/admin/globals/accueil/preview', 'accueil/apercu'],
  ['/admin/account', 'compte'],
].filter(Boolean)

const carte = new Map(ECRANS.map(([u, d]) => [u, `${BASE}/${DEMO}/${d ? d + '/' : ''}`]))
const cartePaths = new Map(ECRANS.filter(([u]) => !u.includes('?')).map(([u, d]) => [u, `${BASE}/${DEMO}/${d ? d + '/' : ''}`]))
const INDISPONIBLE = `${BASE}/${DEMO}/indisponible/`

const BANDEAU = `<div style="position:sticky;top:0;z-index:10000;background:#1f1a21;color:#fff;text-align:center;font:600 14px/1.4 system-ui,sans-serif;padding:8px 12px">
Démonstration de l’espace d’administration (compte éditrice) : vous pouvez cliquer d’écran en écran, mais rien n’est enregistré.
<a href="${BASE}/" style="color:#f0c6ff;margin-left:8px">Voir le site</a></div>`

const fichiers = new Set()

async function capturer(pageW, url, dossier, action) {
  if (action !== 'sur-place') {
    await pageW.goto(SRC + url, { waitUntil: 'networkidle', timeout: 90_000 })
    await pageW.waitForTimeout(1500)
  }
  if (action === 'deplier') {
    // déplier les onglets / blocs repliés pour montrer leur contenu
    // bouton « Afficher tout » au-dessus des listes d'onglets / de blocs
    for (const b of await pageW.$$('button:has-text("Afficher tout")')) await b.click().catch(() => {})
    await pageW.waitForTimeout(1000)
    await pageW.mouse.click(5, 300) // referme un éventuel menu ouvert
  }
  const res = await pageW.evaluate(
    ({ SRC, BASE, carte, cartePaths, INDISPONIBLE, BANDEAU }) => {
      const assets = []
      const origin = location.origin
      const versStatique = (brut) => {
        if (!brut || brut.startsWith('#') || brut.startsWith('mailto:') || brut.startsWith('data:') || brut.startsWith('blob:')) return brut
        let u
        try {
          u = new URL(brut, location.href)
        } catch {
          return brut
        }
        if (u.origin !== origin) return brut
        const p = u.pathname
        if (p.startsWith('/_next/static/') || p.startsWith('/api/media/file/') || /^\/[^/]+\.(png|jpe?g|svg|ico|webp)$/i.test(p)) {
          assets.push(p)
          return BASE + p
        }
        if (p.startsWith('/admin')) {
          const k = p.replace(/\/$/, '') + u.search
          return carte[k] || cartePaths[p.replace(/\/$/, '') || '/admin'] || INDISPONIBLE
        }
        if (p === '/apercu') {
          const c = u.searchParams.get('chemin') || '/'
          return BASE + (c === '/' ? '/' : c.replace(/\/$/, '') + '/')
        }
        if (p.startsWith('/api')) return INDISPONIBLE
        return BASE + (p === '/' ? '/' : p.replace(/\/$/, '') + '/')
      }
      // styles injectés par JavaScript (menus déroulants…) : les recopier dans le HTML
      for (const sheet of Array.from(document.styleSheets)) {
        const node = sheet.ownerNode
        if (node && node.tagName === 'STYLE') {
          try {
            const css = Array.from(sheet.cssRules).map((r) => r.cssText).join('\n')
            if (css.length > (node.textContent || '').length) node.textContent = css
          } catch {}
        }
      }
      // figer les valeurs des champs dans le HTML
      document.querySelectorAll('input').forEach((i) => {
        if (i.type === 'checkbox' || i.type === 'radio') i.checked ? i.setAttribute('checked', '') : i.removeAttribute('checked')
        else if (i.type !== 'password') i.setAttribute('value', i.value)
      })
      document.querySelectorAll('textarea').forEach((t) => (t.textContent = t.value))
      document.querySelectorAll('[contenteditable="true"]').forEach((e) => e.setAttribute('contenteditable', 'false'))
      document.querySelectorAll('script, link[rel="preload"][as="script"], link[rel="modulepreload"], next-route-announcer').forEach((e) => e.remove())
      document.querySelectorAll('[href]').forEach((e) => e.setAttribute('href', versStatique(e.getAttribute('href'))))
      document.querySelectorAll('[src]').forEach((e) => e.setAttribute('src', versStatique(e.getAttribute('src'))))
      document.querySelectorAll('[srcset]').forEach((e) => e.removeAttribute('srcset'))
      document.querySelectorAll('form').forEach((f) => f.setAttribute('onsubmit', 'return false'))
      document.querySelectorAll('[style*="url("]').forEach((e) => {
        e.setAttribute('style', e.getAttribute('style').replace(/url\(["']?([^"')]+)["']?\)/g, (_, u) => `url("${versStatique(u)}")`))
      })
      const meta = document.createElement('meta')
      meta.name = 'robots'
      meta.content = 'noindex, nofollow'
      document.head.appendChild(meta)
      document.body.insertAdjacentHTML('afterbegin', BANDEAU)
      return { html: '<!DOCTYPE html>\n' + document.documentElement.outerHTML, assets }
    },
    { SRC, BASE, carte: Object.fromEntries(carte), cartePaths: Object.fromEntries(cartePaths), INDISPONIBLE, BANDEAU },
  )
  res.assets.forEach((a) => fichiers.add(a))
  const dest = path.join(OUT, DEMO, dossier, 'index.html')
  mkdirSync(path.dirname(dest), { recursive: true })
  writeFileSync(dest, res.html)
  console.log(`  ✓ ${url}`)
}

const browser = await chromium.launch()
const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, locale: 'fr-FR' })
const pageW = await ctx.newPage()

// 1. Page de connexion (avant de se connecter) : le bouton mène au tableau de bord de la démo
await pageW.goto(SRC + '/admin/login', { waitUntil: 'networkidle' })
await pageW.fill('input[name="email"]', process.env.EDITRICE_EMAIL)
const loginHtml = await pageW.evaluate(({ BASE, BANDEAU }) => {
  const assets = []
  document.querySelectorAll('script, link[rel="preload"][as="script"], link[rel="modulepreload"]').forEach((e) => e.remove())
  document.querySelectorAll('link[href^="/_next/static/"]').forEach((l) => {
    assets.push(l.getAttribute('href'))
    l.setAttribute('href', BASE + l.getAttribute('href'))
  })
  document.querySelectorAll('img[src^="/"], link[rel~="icon"][href^="/"]').forEach((e) => {
    const attr = e.tagName === 'IMG' ? 'src' : 'href'
    const v = e.getAttribute(attr)
    assets.push(v.split('?')[0])
    e.setAttribute(attr, BASE + v)
  })
  document.querySelectorAll('input[name="email"]').forEach((i) => i.setAttribute('value', i.value))
  document.querySelectorAll('form').forEach((f) => {
    f.setAttribute('action', `${BASE}/admin-demo/`)
    f.setAttribute('method', 'get')
    f.setAttribute('onsubmit', `location.href='${BASE}/admin-demo/';return false`)
  })
  document.querySelectorAll('a[href]').forEach((a) => a.setAttribute('href', `${BASE}/admin-demo/indisponible/`))
  document.body.insertAdjacentHTML('afterbegin', BANDEAU.replace('cliquer d’écran en écran', 'cliquer sur « Se connecter » (sans mot de passe)'))
  return { html: '<!DOCTYPE html>\n' + document.documentElement.outerHTML, assets }
}, { BASE, BANDEAU })
loginHtml.assets.forEach((a) => fichiers.add(a))
mkdirSync(path.join(OUT, DEMO, 'connexion'), { recursive: true })
writeFileSync(path.join(OUT, DEMO, 'connexion', 'index.html'), loginHtml.html)
console.log('  ✓ /admin/login')

// 2. Connexion réelle en éditrice (page rechargée : la copie ci-dessus a modifié le formulaire)
await pageW.goto(SRC + '/admin/login', { waitUntil: 'networkidle' })
await pageW.fill('input[name="email"]', process.env.EDITRICE_EMAIL)
await pageW.fill('input[name="password"]', process.env.EDITRICE_PASSWORD)
await Promise.all([pageW.waitForURL(/\/admin\/?$/, { timeout: 60_000 }), pageW.click('button[type="submit"]')])
for (const [url, dossier, action] of ECRANS) {
  try {
    await capturer(pageW, url, dossier, action)
  } catch (e) {
    console.log(`  ✗ ${url} : ${e.message.split('\n')[0]}`)
  }
}

// 3. Page « non disponible dans la démo » (gabarit : tableau de bord)
await pageW.goto(SRC + '/admin', { waitUntil: 'networkidle' })
await pageW.evaluate(() => {
  const zone = document.querySelector('.dashboard') || document.querySelector('main') || document.body
  zone.innerHTML = `<div style="padding:3rem 2rem;max-width:640px"><h1>Écran non inclus dans la démonstration</h1>
  <p style="margin:1rem 0">Cet écran existe dans la vraie administration, mais il n’a pas été copié dans cette démo.</p>
  <p><a href="#" onclick="history.back();return false">← Revenir à l’écran précédent</a></p></div>`
})
await capturer(pageW, '/admin', 'indisponible', 'sur-place').catch((e) => console.log('  ✗ indisponible', e.message))
await browser.close()

// 4. Fichiers (CSS de l'admin, vignettes)
let ok = 0
for (const f of fichiers) {
  const dest = path.join(OUT, f)
  if (existsSync(dest)) {
    ok++
    continue
  }
  const r = await fetch(SRC + f)
  if (!r.ok) continue
  mkdirSync(path.dirname(dest), { recursive: true })
  writeFileSync(dest, Buffer.from(await r.arrayBuffer()))
  ok++
}
console.log(`Admin : ${ECRANS.length + 1} écrans copiés, ${ok}/${fichiers.size} fichiers`)

// 5. L'écran « nouvel article » a créé un brouillon vide (enregistrement automatique) : on le supprime
const { token } = await (
  await fetch(SRC + '/api/users/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD }),
  })
).json()
for (const coll of ['articles', 'pages', 'categories', 'media']) {
  const r = await (
    await fetch(`${SRC}/api/${coll}?draft=true&depth=0&limit=50&where[createdAt][greater_than]=${encodeURIComponent(new Date(Date.now() - 30 * 60_000).toISOString())}`, {
      headers: { Authorization: `JWT ${token}` },
    })
  ).json()
  for (const d of r.docs || [])
    if (!d.titre && !d.nom && !d.filename && !d.ancienneUrl)
      await fetch(`${SRC}/api/${coll}/${d.id}`, { method: 'DELETE', headers: { Authorization: `JWT ${token}` } })
}
