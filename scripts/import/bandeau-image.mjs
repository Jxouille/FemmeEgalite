// Ajoute l'image de la une du dernier numéro au bandeau de l'accueil s'il n'en a pas (correctif ponctuel).
// Usage : node --env-file=.env scripts/import/bandeau-image.mjs
const BASE = process.env.IMPORT_URL || 'http://localhost:3000'
const { token } = await (
  await fetch(`${BASE}/api/users/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD }),
  })
).json()
const h = { Authorization: `JWT ${token}`, 'Content-Type': 'application/json' }
const media = await (
  await fetch(`${BASE}/api/media?where[ancienneUrl][equals]=images/e/e10/E107-UNE.png&limit=1`, { headers: h })
).json()
const accueil = await (await fetch(`${BASE}/api/globals/accueil?depth=0&draft=true`, { headers: h })).json()
const id = media.docs?.[0]?.id
const bandeau = accueil.blocs?.find((b) => b.blockType === 'bandeau')
if (!id || !bandeau || bandeau.image) {
  console.log('Rien à faire', { id, image: bandeau?.image })
  process.exit(0)
}
bandeau.image = id
const r = await fetch(`${BASE}/api/globals/accueil`, {
  method: 'POST',
  headers: h,
  body: JSON.stringify({ blocs: accueil.blocs, _status: 'published' }),
})
console.log('Bandeau mis à jour :', r.status)
