import type { GlobalConfig } from 'payload'
import { hiddenUnlessAdmin, isAdmin } from '../access/roles'

export const Parametres: GlobalConfig = {
  slug: 'parametres',
  label: 'Paramètres du site',
  admin: {
    group: 'Réglages',
    hidden: hiddenUnlessAdmin,
    description: 'Nom, logo, slogan, réseaux sociaux et coordonnées affichés sur tout le site.',
  },
  access: { read: () => true, update: isAdmin },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'nomSite',
          label: 'Nom du site',
          type: 'text',
          required: true,
          defaultValue: 'Organisation de Femmes Égalité',
        },
        {
          name: 'slogan',
          label: 'Slogan',
          type: 'text',
          defaultValue: 'Pour l’Émancipation et le Progrès Social',
        },
      ],
    },
    {
      name: 'description',
      label: 'Description du site (Google, Facebook)',
      type: 'textarea',
      defaultValue:
        'L’Organisation de Femmes Égalité se mobilise pour les femmes des milieux populaires : droits des femmes, travailleuses sans-papiers, luttes sociales et solidarité internationale.',
    },
    { name: 'logo', label: 'Logo', type: 'upload', relationTo: 'media' },
    {
      name: 'reseaux',
      label: 'Réseaux sociaux',
      type: 'array',
      labels: { singular: 'Réseau', plural: 'Réseaux' },
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'reseau',
              label: 'Réseau',
              type: 'select',
              required: true,
              options: [
                { label: 'Facebook', value: 'facebook' },
                { label: 'Instagram', value: 'instagram' },
                { label: 'YouTube', value: 'youtube' },
                { label: 'X / Twitter', value: 'x' },
                { label: 'Autre', value: 'autre' },
              ],
            },
            { name: 'url', label: 'Adresse', type: 'text', required: true },
          ],
        },
      ],
    },
    {
      name: 'coordonnees',
      label: 'Coordonnées',
      type: 'group',
      fields: [
        { name: 'email', label: 'E-mail', type: 'email' },
        { name: 'telephone', label: 'Téléphone', type: 'text' },
        { name: 'adresse', label: 'Adresse postale', type: 'textarea' },
      ],
    },
    {
      name: 'piedDePage',
      label: 'Texte du pied de page (facultatif)',
      type: 'textarea',
    },
  ],
}
