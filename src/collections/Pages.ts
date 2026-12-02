import type { CollectionConfig } from 'payload'
import { isEditor, publishedOrEditor } from '../access/roles'
import { editor } from '../fields/richText'
import { searchTextField } from '../fields/searchText'
import { slugField } from '../fields/slug'
import { previewUrl } from '../utilities/preview'

export const Pages: CollectionConfig = {
  slug: 'pages',
  labels: { singular: 'Page fixe', plural: 'Pages fixes' },
  admin: {
    group: 'Contenus',
    useAsTitle: 'titre',
    defaultColumns: ['titre', 'slug', '_status', 'updatedAt'],
    description:
      'Pages permanentes qui ne sont pas des actualités : Contact, Permanences, Comités, Plateforme…',
    preview: (doc) => previewUrl('pages', doc?.slug as string),
    livePreview: {
      url: ({ data }) => previewUrl('pages', data?.slug as string),
    },
  },
  versions: {
    drafts: { autosave: { interval: 1500 } },
    maxPerDoc: 30,
  },
  access: {
    read: publishedOrEditor,
    create: isEditor,
    update: isEditor,
    delete: isEditor,
  },
  fields: [
    { name: 'titre', label: 'Titre', type: 'text', required: true },
    { name: 'contenu', label: 'Contenu', type: 'richText', editor },
    {
      name: 'resume',
      label: 'Description courte (référencement)',
      type: 'textarea',
      admin: { description: 'Une phrase qui résume la page, utilisée par Google et Facebook.' },
    },
    slugField('titre', 'pages'),
    searchTextField,
    {
      name: 'ancienneUrl',
      label: 'Adresse sur l’ancien site',
      type: 'text',
      index: true,
      unique: true,
      admin: { position: 'sidebar', description: 'Ex. « nos-permanences.php ».' },
    },
  ],
}
