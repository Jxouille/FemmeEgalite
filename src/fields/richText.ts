import type { Block } from 'payload'
import {
  BlocksFeature,
  FixedToolbarFeature,
  HeadingFeature,
  LinkFeature,
  UploadFeature,
  lexicalEditor,
} from '@payloadcms/richtext-lexical'

/** Bloc « Vidéo » : intégrer une vidéo YouTube (ou autre lien de vidéo) dans le texte. */
export const VideoBlock: Block = {
  slug: 'video',
  labels: { singular: 'Vidéo', plural: 'Vidéos' },
  fields: [
    {
      name: 'url',
      label: 'Adresse de la vidéo',
      type: 'text',
      required: true,
      admin: {
        description:
          'Copiez l’adresse de la vidéo YouTube (ex. https://www.youtube.com/watch?v=…) ou Dailymotion/Vimeo.',
      },
    },
    { name: 'legende', label: 'Légende (facultatif)', type: 'text' },
  ],
}

/** Bloc « Document PDF » : affiche un PDF directement dans la page, avec un lien de téléchargement. */
export const PdfBlock: Block = {
  slug: 'pdf',
  labels: { singular: 'Document PDF', plural: 'Documents PDF' },
  fields: [
    {
      name: 'document',
      label: 'Document',
      type: 'upload',
      relationTo: 'media',
      required: true,
      filterOptions: { mimeType: { equals: 'application/pdf' } },
    },
    {
      name: 'affichage',
      label: 'Affichage',
      type: 'radio',
      defaultValue: 'lien',
      options: [
        { label: 'Un bouton « Télécharger le PDF »', value: 'lien' },
        { label: 'Le document visible dans la page (+ bouton)', value: 'integre' },
      ],
    },
    { name: 'titre', label: 'Texte du bouton (facultatif)', type: 'text' },
  ],
}

/** Éditeur de texte commun aux articles, pages et blocs « Texte libre ». */
export const editor = lexicalEditor({
  features: ({ defaultFeatures }) => [
    ...defaultFeatures.filter(
      (f) => !['heading', 'link', 'upload', 'checklist', 'inlineCode', 'relationship'].includes(f.key),
    ),
    HeadingFeature({ enabledHeadingSizes: ['h2', 'h3', 'h4'] }),
    LinkFeature({ enabledCollections: ['articles', 'pages', 'categories'] }),
    UploadFeature({
      collections: {
        media: {
          fields: [
            {
              name: 'taille',
              label: 'Taille d’affichage',
              type: 'select',
              defaultValue: 'moyenne',
              options: [
                { label: 'Petite', value: 'petite' },
                { label: 'Moyenne', value: 'moyenne' },
                { label: 'Pleine largeur', value: 'grande' },
              ],
            },
            {
              name: 'lien',
              label: 'Cliquer sur l’image ouvre… (facultatif)',
              type: 'text',
              admin: { description: 'Une adresse web. Laissez vide pour ouvrir l’image en grand.' },
            },
          ],
        },
      },
    }),
    BlocksFeature({ blocks: [VideoBlock, PdfBlock] }),
    FixedToolbarFeature(),
  ],
})
