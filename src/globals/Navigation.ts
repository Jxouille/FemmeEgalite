import type { GlobalConfig } from 'payload'
import { isEditor } from '../access/roles'
import { linkFields } from '../fields/link'

export const Navigation: GlobalConfig = {
  slug: 'navigation',
  label: 'Menu du site',
  admin: {
    group: 'Organisation du site',
    description:
      'Les onglets du menu en haut du site. Attrapez un onglet par la poignée ⋮⋮ à gauche pour le déplacer. Chaque onglet peut avoir des sous-onglets.',
  },
  access: { read: () => true, update: isEditor },
  fields: [
    {
      name: 'onglets',
      label: 'Onglets',
      type: 'array',
      labels: { singular: 'Onglet', plural: 'Onglets' },
      admin: {
        initCollapsed: true,
        components: { RowLabel: '/components/admin/NavRowLabel#NavRowLabel' },
      },
      fields: [
        ...linkFields({ allowNone: true }),
        {
          name: 'sousOnglets',
          label: 'Sous-onglets',
          type: 'array',
          labels: { singular: 'Sous-onglet', plural: 'Sous-onglets' },
          admin: {
            initCollapsed: true,
            components: { RowLabel: '/components/admin/NavRowLabel#NavRowLabel' },
          },
          fields: linkFields(),
        },
      ],
    },
  ],
}
