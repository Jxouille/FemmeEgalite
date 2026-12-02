import type { CollectionConfig } from 'payload'
import { adminOrSelf, hiddenUnlessAdmin, isAdmin, isAdminField } from '../access/roles'

export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: 'Utilisatrice', plural: 'Utilisatrices' },
  admin: {
    useAsTitle: 'email',
    defaultColumns: ['nom', 'email', 'role'],
    group: 'Réglages',
    hidden: hiddenUnlessAdmin,
    description: 'Comptes qui peuvent se connecter à l’administration du site.',
  },
  auth: {
    tokenExpiration: 60 * 60 * 24 * 7,
    maxLoginAttempts: 10,
    lockTime: 10 * 60 * 1000,
  },
  access: {
    admin: ({ req }) => Boolean(req.user),
    create: isAdmin,
    read: adminOrSelf,
    update: adminOrSelf,
    delete: isAdmin,
  },
  fields: [
    { name: 'nom', label: 'Nom', type: 'text' },
    {
      name: 'role',
      label: 'Rôle',
      type: 'select',
      required: true,
      defaultValue: 'editrice',
      saveToJWT: true,
      options: [
        { label: 'Administratrice (tout, y compris les comptes et les réglages)', value: 'admin' },
        { label: 'Éditrice (articles, pages, catégories, médias, menu, accueil)', value: 'editrice' },
      ],
      access: { create: isAdminField, update: isAdminField },
    },
  ],
}
