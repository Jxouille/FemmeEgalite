import path from 'path'
import type { CollectionConfig } from 'payload'
import { isEditor } from '../access/roles'

export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: 'Image ou document', plural: 'Images et documents' },
  admin: {
    group: 'Contenus',
    useAsTitle: 'filename',
    defaultColumns: ['filename', 'alt', 'mimeType', 'updatedAt'],
    description:
      'Toutes les images, affiches et documents (PDF…) du site. Glissez un fichier ici pour l’ajouter.',
  },
  access: {
    read: () => true,
    create: isEditor,
    update: isEditor,
    delete: isEditor,
  },
  upload: {
    staticDir: process.env.MEDIA_DIR || path.resolve(process.cwd(), 'media'),
    mimeTypes: [
      'image/*',
      'application/pdf',
      'application/msword',
      'application/x-cfb', // anciens fichiers Word .doc, ainsi reconnus par le serveur
      'application/vnd.ms-excel',
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.*',
      'application/vnd.oasis.opendocument.*',
    ],
    adminThumbnail: 'vignette',
    focalPoint: true,
    imageSizes: [
      { name: 'vignette', width: 400, withoutEnlargement: true },
      { name: 'moyenne', width: 900, withoutEnlargement: true },
      { name: 'grande', width: 1600, withoutEnlargement: true },
    ],
  },
  fields: [
    {
      name: 'alt',
      label: 'Texte alternatif',
      type: 'text',
      admin: {
        description:
          'Décrivez l’image en une phrase (ex. « Affiche de la manifestation du 8 mars 2026 »). Lu par les personnes malvoyantes.',
      },
    },
    {
      name: 'legende',
      label: 'Légende (facultatif)',
      type: 'text',
    },
    {
      name: 'ancienneUrl',
      label: 'Adresse sur l’ancien site',
      type: 'text',
      index: true,
      admin: {
        readOnly: true,
        position: 'sidebar',
        description: 'Remplie automatiquement lors de l’import depuis Wifeo.',
        condition: (data) => Boolean(data?.ancienneUrl),
      },
    },
  ],
}
