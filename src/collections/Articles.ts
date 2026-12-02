import type { CollectionConfig } from 'payload'
import { isEditor, publishedOrEditor } from '../access/roles'
import { editor } from '../fields/richText'
import { searchTextField } from '../fields/searchText'
import { slugField } from '../fields/slug'
import { previewUrl } from '../utilities/preview'

export const Articles: CollectionConfig = {
  slug: 'articles',
  labels: { singular: 'Article', plural: 'Articles' },
  admin: {
    group: 'Contenus',
    useAsTitle: 'titre',
    defaultColumns: ['titre', 'datePublication', 'categories', '_status', 'aVerifier', 'epingle'],
    listSearchableFields: ['titre', 'slug', 'ancienneUrl'],
    description:
      'Actualités, communiqués, comptes rendus… Pour retrouver ceux à vérifier : bouton « Filtres » → « À vérifier » → « est égal à » → coché.',
    preview: (doc) => previewUrl('articles', doc?.slug as string),
    livePreview: {
      url: ({ data }) => previewUrl('articles', data?.slug as string),
    },
    pagination: { defaultLimit: 50 },
  },
  defaultSort: '-datePublication',
  versions: {
    drafts: { autosave: { interval: 1500 }, schedulePublish: false },
    maxPerDoc: 30,
  },
  access: {
    read: publishedOrEditor,
    create: isEditor,
    update: isEditor,
    delete: isEditor,
  },
  fields: [
    {
      name: 'titre',
      label: 'Titre',
      type: 'text',
      required: true,
    },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Contenu',
          fields: [
            {
              name: 'imageUne',
              label: 'Image à la une',
              type: 'upload',
              relationTo: 'media',
              admin: { description: 'Image affichée en haut de l’article et dans les listes (facultatif).' },
            },
            {
              name: 'contenu',
              label: 'Texte de l’article',
              type: 'richText',
              editor,
            },
            {
              name: 'piecesJointes',
              label: 'Pièces jointes',
              type: 'upload',
              relationTo: 'media',
              hasMany: true,
              admin: {
                description: 'Documents à télécharger (PDF, tracts…), affichés en bas de l’article.',
              },
            },
          ],
        },
        {
          label: 'Résumé et référencement',
          fields: [
            {
              name: 'resume',
              label: 'Résumé (facultatif)',
              type: 'textarea',
              admin: {
                description:
                  'Une ou deux phrases affichées dans les listes d’articles et sur Facebook. Si vide, le début du texte est utilisé.',
              },
            },
          ],
        },
      ],
    },
    // --- Colonne de droite ---
    {
      name: 'datePublication',
      label: 'Date de publication',
      type: 'date',
      required: true,
      defaultValue: () => new Date().toISOString(),
      index: true,
      admin: {
        position: 'sidebar',
        date: { pickerAppearance: 'dayOnly', displayFormat: 'd MMMM yyyy' },
        description: 'Les articles les plus récents apparaissent en premier.',
      },
    },
    {
      name: 'categories',
      label: 'Catégorie(s)',
      type: 'relationship',
      relationTo: 'categories',
      hasMany: true,
      admin: { position: 'sidebar' },
    },
    {
      name: 'epingle',
      label: 'Épingler en haut de l’accueil',
      type: 'checkbox',
      defaultValue: false,
      index: true,
      admin: {
        position: 'sidebar',
        description: 'L’article s’affiche dans le bloc « Articles à la une » de l’accueil.',
      },
    },
    {
      name: 'aVerifier',
      label: 'À vérifier',
      type: 'checkbox',
      defaultValue: false,
      index: true,
      admin: {
        position: 'sidebar',
        description:
          'Coché lors de l’import quand la date, la catégorie ou le découpage sont incertains. Décochez une fois l’article relu.',
      },
    },
    {
      name: 'noteVerification',
      label: 'Pourquoi à vérifier ?',
      type: 'textarea',
      admin: {
        position: 'sidebar',
        condition: (data) => Boolean(data?.aVerifier),
        description: 'Explication laissée par l’import automatique.',
      },
    },
    slugField('titre', 'articles'),
    searchTextField,
    {
      name: 'ancienneUrl',
      label: 'Adresse sur l’ancien site',
      type: 'text',
      index: true,
      unique: true,
      admin: {
        position: 'sidebar',
        description: 'Ex. « clara-zetkin.php ». Les visiteurs de l’ancienne adresse seront redirigés ici.',
      },
    },
  ],
}
