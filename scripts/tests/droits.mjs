#!/usr/bin/env node
// Vérifie les droits des rôles via l'API REST.
// Usage : node --env-file=.env scripts/tests/droits.mjs [http://localhost:3000]
const BASE = process.argv[2] || process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000'
let echecs = 0
const ok = (cond, msg) => {
  console.log(`${cond ? '✅' : '❌'} ${msg}`)
  if (!cond) echecs++
}

async function login(email, password) {
  const r = await fetch(`${BASE}/api/users/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  const j = await r.json()
  if (!j.token) throw new Error(`Connexion impossible pour ${email} : ${JSON.stringify(j)}`)
  return { Authorization: `JWT ${j.token}`, 'Content-Type': 'application/json' }
}
const api = (h) => async (method, path, body) => {
  const r = await fetch(`${BASE}/api${path}`, { method, headers: h, body: body && JSON.stringify(body) })
  let j = null
  try {
    j = await r.json()
  } catch {}
  return { status: r.status, json: j }
}

const admin = api(await login(process.env.ADMIN_EMAIL, process.env.ADMIN_PASSWORD))
const edit = api(await login(process.env.EDITRICE_EMAIL, process.env.EDITRICE_PASSWORD))

// --- Éditrice ---
const u = await edit('GET', '/users')
ok(u.json?.totalDocs === 1, `éditrice : ne voit que son propre compte (voit ${u.json?.totalDocs})`)
const cu = await edit('POST', '/users', { email: 'pirate@example.org', password: 'xxxxxxxx1', role: 'admin' })
ok(cu.status === 403, `éditrice : ne peut pas créer de compte (HTTP ${cu.status})`)
const me = u.json?.docs?.[0]
if (me) {
  await edit('PATCH', `/users/${me.id}`, { role: 'admin' })
  const after = await admin('GET', `/users/${me.id}`)
  ok(after.json?.role === 'editrice', `éditrice : ne peut pas se donner le rôle admin (rôle = ${after.json?.role})`)
}
const p = await edit('POST', '/globals/parametres', { slogan: 'test' })
ok(p.status === 403, `éditrice : ne peut pas modifier les paramètres du site (HTTP ${p.status})`)
const acc = await edit('GET', '/access')
ok(
  acc.json?.collections?.users?.create?.permission !== true &&
    acc.json?.globals?.parametres?.update?.permission !== true,
  'éditrice : l’admin ne lui donne ni la gestion des comptes ni les paramètres',
)

const cat = await edit('POST', '/categories', { nom: `Test droits ${Date.now()}` })
ok(cat.status === 201, `éditrice : peut créer une catégorie (HTTP ${cat.status})`)
const art = await edit('POST', '/articles?draft=true', {
  titre: 'Article de test des droits',
  _status: 'draft',
  categories: cat.json?.doc?.id ? [cat.json.doc.id] : [],
})
ok(art.status === 201, `éditrice : peut créer un article (HTTP ${art.status})`)
const pub = await edit('PATCH', `/articles/${art.json?.doc?.id}`, { _status: 'published' })
ok(pub.status === 200, `éditrice : peut publier un article (HTTP ${pub.status})`)
const nav = await edit('GET', '/globals/navigation')
const navW = await edit('POST', '/globals/navigation', { onglets: nav.json?.onglets ?? [] })
ok(navW.status === 200, `éditrice : peut modifier le menu (HTTP ${navW.status})`)
const accueil = await edit('GET', '/globals/accueil?draft=true')
const accW = await edit('POST', '/globals/accueil?draft=true', { blocs: accueil.json?.blocs ?? [] })
ok(accW.status === 200, `éditrice : peut modifier l’accueil (HTTP ${accW.status})`)

// --- Réorganisation de l'accueil par l'éditrice ---
const blocs = accueil.json?.blocs ?? []
if (blocs.length >= 2) {
  const premier = async () => {
    const html = await (await fetch(BASE + '/')).text()
    const iBandeau = html.indexOf('class="bandeau')
    const iFil = html.indexOf('class="fil"')
    return iBandeau !== -1 && (iFil === -1 || iBandeau < iFil) ? 'bandeau' : 'autre'
  }
  const avant = await premier()
  const inverse = [...blocs].reverse().map(({ id, ...b }) => b)
  await edit('POST', '/globals/accueil', { blocs: inverse, _status: 'published' })
  const apres = await premier()
  ok(avant !== apres, `éditrice : réordonner les blocs change l’accueil (premier bloc : ${avant} → ${apres})`)
  await edit('POST', '/globals/accueil', { blocs: blocs.map(({ id, ...b }) => b), _status: 'published' })
  ok((await premier()) === avant, 'accueil restauré dans son ordre initial')
}

// --- Admin ---
const ua = await admin('GET', '/users')
ok(ua.json?.totalDocs >= 2, `admin : voit tous les comptes (${ua.json?.totalDocs})`)
const pa = await admin('GET', '/globals/parametres')
const pw = await admin('POST', '/globals/parametres', { nomSite: pa.json?.nomSite || 'Organisation de Femmes Égalité' })
ok(pw.status === 200, `admin : peut modifier les paramètres (HTTP ${pw.status})`)

// --- Public ---
const anon = api({})
const brouillon = await edit('POST', '/articles?draft=true', { titre: 'Brouillon secret', _status: 'draft' })
const vu = await anon('GET', `/articles/${brouillon.json?.doc?.id}`)
ok(vu.status === 403 || vu.status === 404, `public : ne voit pas les brouillons (HTTP ${vu.status})`)
const home = await fetch(BASE + '/')
ok(home.status === 200, `public : la page d’accueil répond (HTTP ${home.status})`)

// ménage
for (const id of [art.json?.doc?.id, brouillon.json?.doc?.id]) if (id) await admin('DELETE', `/articles/${id}`)
if (cat.json?.doc?.id) await admin('DELETE', `/categories/${cat.json.doc.id}`)

console.log(echecs ? `\n${echecs} échec(s)` : '\nTous les tests de droits passent.')
process.exit(echecs ? 1 : 0)
