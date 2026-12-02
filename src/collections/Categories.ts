import type { CollectionConfig } from 'payload'
import { isEditor } from '../access/roles'
import { slugField } from '../fields/slug'

export const Categories: CollectionConfig = {
  slug: 'categories',
  labels: { singular: 'Catégorie', plural: 'Catégories' },
  admin: {
    group: 'Contenus',
    useAsTitle: 'nom',
    defaultColumns: ['nom', 'parent', 'slug'],
    description:
      'Les rubriques qui regroupent les articles (ex. « 8 mars », « Palestine »). Une catégorie peut être rangée dans une autre.',
  },
  defaultSort: 'nom',
  access: {
    read: () => true,
    create: isEditor,
    update: isEditor,
    delete: isEditor,
  },
  fields: [
    { name: 'nom', label: 'Nom', type: 'text', required: true },
    slugField('nom', 'categories'),
    {
      name: 'description',
      label: 'Description (facultatif)',
      type: 'textarea',
      admin: { description: 'Quelques lignes affichées en haut de la page de la catégorie.' },
    },
    {
      name: 'parent',
      label: 'Catégorie parente (facultatif)',
      type: 'relationship',
      relationTo: 'categories',
      admin: {
        position: 'sidebar',
        description: 'Pour ranger cette catégorie dans une autre (ex. « 2018 » dans « Communiqués »).',
      },
      filterOptions: ({ id }) => (id ? { id: { not_equals: id } } : true),
    },
    {
      name: 'ancienneUrl',
      label: 'Adresse sur l’ancien site',
      type: 'text',
      index: true,
      admin: {
        position: 'sidebar',
        description: 'Ex. « pc-2018.php ». Les visiteurs de l’ancienne adresse seront redirigés ici.',
      },
    },
  ],
}
