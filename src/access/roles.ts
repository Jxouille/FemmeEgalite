import type { Access, FieldAccess } from 'payload'

/** Rôles disponibles. `admin` : tout. `editrice` : contenus, médias, menu, accueil. */
export const ROLES = ['admin', 'editrice'] as const
export type Role = (typeof ROLES)[number]

type MaybeUser = { role?: Role | null } | null | undefined

export const userIsAdmin = (user: MaybeUser): boolean => user?.role === 'admin'
export const userIsEditor = (user: MaybeUser): boolean =>
  user?.role === 'admin' || user?.role === 'editrice'

export const isAdmin: Access = ({ req }) => userIsAdmin(req.user as MaybeUser)
export const isEditor: Access = ({ req }) => userIsEditor(req.user as MaybeUser)
export const isAdminField: FieldAccess = ({ req }) => userIsAdmin(req.user as MaybeUser)

/** Lecture publique des contenus publiés ; les éditrices voient aussi les brouillons. */
export const publishedOrEditor: Access = ({ req }) => {
  if (userIsEditor(req.user as MaybeUser)) return true
  return { _status: { equals: 'published' } }
}

/** Un compte peut lire/modifier son propre profil ; l'admin peut tout. */
export const adminOrSelf: Access = ({ req }) => {
  const user = req.user as (MaybeUser & { id?: number | string }) | null
  if (!user) return false
  if (userIsAdmin(user)) return true
  return { id: { equals: user.id } }
}

/** Masque une entrée du menu de l'admin aux non-administratrices. */
export const hiddenUnlessAdmin = ({ user }: { user: unknown }) => !userIsAdmin(user as MaybeUser)
