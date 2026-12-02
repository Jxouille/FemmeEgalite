import type { Field } from 'payload'

type LinkOpts = { allowNone?: boolean; labelRequired?: boolean }

/**
 * Groupe de champs « lien » : vers une page, une catégorie, un article ou une adresse externe.
 * Utilisé par le menu et les blocs de l'accueil.
 */
export const linkFields = ({ allowNone = false, labelRequired = true }: LinkOpts = {}): Field[] => [
  {
    type: 'row',
    fields: [
      {
        name: 'libelle',
        label: 'Texte affiché',
        type: 'text',
        required: labelRequired,
        admin: { width: '50%' },
      },
      {
        name: 'typeLien',
        label: 'Mène vers',
        type: 'select',
        required: true,
        defaultValue: allowNone ? 'aucun' : 'page',
        options: [
          ...(allowNone ? [{ label: 'Rien (simple titre qui ouvre le sous-menu)', value: 'aucun' }] : []),
          { label: 'Une page fixe', value: 'page' },
          { label: 'Une catégorie', value: 'categorie' },
          { label: 'Un article', value: 'article' },
          { label: 'Une adresse web (externe)', value: 'url' },
        ],
        admin: { width: '50%' },
      },
    ],
  },
  {
    name: 'page',
    label: 'Page',
    type: 'relationship',
    relationTo: 'pages',
    admin: { condition: (_, s) => s?.typeLien === 'page' },
  },
  {
    name: 'categorie',
    label: 'Catégorie',
    type: 'relationship',
    relationTo: 'categories',
    admin: { condition: (_, s) => s?.typeLien === 'categorie' },
  },
  {
    name: 'article',
    label: 'Article',
    type: 'relationship',
    relationTo: 'articles',
    admin: { condition: (_, s) => s?.typeLien === 'article' },
  },
  {
    type: 'row',
    admin: { condition: (_, s) => s?.typeLien === 'url' },
    fields: [
      {
        name: 'url',
        label: 'Adresse web',
        type: 'text',
        admin: { width: '70%', placeholder: 'https://…' },
      },
      {
        name: 'nouvelOnglet',
        label: 'Ouvrir dans un nouvel onglet',
        type: 'checkbox',
        admin: { width: '30%' },
      },
    ],
  },
]
