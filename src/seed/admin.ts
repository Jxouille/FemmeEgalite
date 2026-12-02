import type { Payload } from 'payload'

/**
 * Crée le compte administratrice défini dans le .env (ADMIN_EMAIL / ADMIN_PASSWORD) s'il n'existe pas,
 * et éventuellement un compte éditrice de test (EDITRICE_EMAIL / EDITRICE_PASSWORD).
 * Appelé au démarrage de l'application (onInit) et via `npm run seed`.
 */
export async function seedComptes(payload: Payload): Promise<void> {
  const comptes = [
    {
      email: process.env.ADMIN_EMAIL,
      password: process.env.ADMIN_PASSWORD,
      role: 'admin' as const,
      nom: 'Administratrice',
    },
    {
      email: process.env.EDITRICE_EMAIL,
      password: process.env.EDITRICE_PASSWORD,
      role: 'editrice' as const,
      nom: 'Éditrice',
    },
  ]
  for (const c of comptes) {
    if (!c.email || !c.password) continue
    const existing = await payload.find({
      collection: 'users',
      where: { email: { equals: c.email.toLowerCase() } },
      limit: 1,
      overrideAccess: true,
    })
    if (existing.totalDocs > 0) continue
    await payload.create({
      collection: 'users',
      data: { email: c.email, password: c.password, role: c.role, nom: c.nom },
      overrideAccess: true,
    })
    payload.logger.info(`Compte ${c.role} créé : ${c.email}`)
  }
}
