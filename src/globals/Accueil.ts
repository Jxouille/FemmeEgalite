import type { Block, GlobalConfig } from 'payload'
import { isEditor } from '../access/roles'
import { editor } from '../fields/richText'
import { linkFields } from '../fields/link'
import { previewUrl } from '../utilities/preview'

const titreBloc = {
  name: 'titre',
  label: 'Titre du bloc (facultatif)',
  type: 'text' as const,
}

const Bandeau: Block = {
  slug: 'bandeau',
  labels: { singular: 'Bandeau', plural: 'Bandeaux' },
  imageURL: undefined,
  fields: [
    { name: 'titre', label: 'Titre', type: 'text', required: true },
    { name: 'texte', label: 'Texte', type: 'textarea' },
    { name: 'image', label: 'Image', type: 'upload', relationTo: 'media' },
    {
      name: 'couleur',
      label: 'Couleur de fond',
      type: 'select',
      defaultValue: 'violet',
      options: [
        { label: 'Violet', value: 'violet' },
        { label: 'Vert', value: 'vert' },
        { label: 'Clair', value: 'clair' },
      ],
    },
    {
      name: 'bouton',
      label: 'Bouton (facultatif)',
      type: 'group',
      fields: linkFields({ labelRequired: false }),
    },
  ],
}

const ArticlesUne: Block = {
  slug: 'articlesUne',
  labels: { singular: 'Articles à la une', plural: 'Articles à la une' },
  fields: [
    { ...titreBloc, defaultValue: 'À la une' },
    {
      name: 'articles',
      label: 'Articles choisis (dans l’ordre)',
      type: 'relationship',
      relationTo: 'articles',
      hasMany: true,
      admin: { description: 'Glissez-déposez pour changer l’ordre.' },
    },
    {
      name: 'inclureEpingles',
      label: 'Ajouter aussi les articles cochés « Épingler en haut de l’accueil »',
      type: 'checkbox',
      defaultValue: true,
    },
  ],
}

const DerniersArticles: Block = {
  slug: 'derniersArticles',
  labels: { singular: 'Derniers articles', plural: 'Derniers articles' },
  fields: [
    { ...titreBloc, defaultValue: 'Dernières actualités' },
    {
      name: 'nombre',
      label: 'Nombre d’articles',
      type: 'number',
      defaultValue: 10,
      min: 1,
      max: 50,
      required: true,
    },
    {
      name: 'categorie',
      label: 'Seulement la catégorie (facultatif)',
      type: 'relationship',
      relationTo: 'categories',
    },
    {
      name: 'affichage',
      label: 'Présentation',
      type: 'radio',
      defaultValue: 'complet',
      options: [
        { label: 'Articles complets (comme un fil d’actualités)', value: 'complet' },
        { label: 'Cartes (image + titre + résumé)', value: 'cartes' },
      ],
    },
    {
      name: 'lienTous',
      label: 'Afficher le lien « Voir tous les articles »',
      type: 'checkbox',
      defaultValue: true,
    },
  ],
}

const CategorieBloc: Block = {
  slug: 'categorie',
  labels: { singular: 'Catégorie', plural: 'Catégories' },
  fields: [
    titreBloc,
    {
      name: 'categorie',
      label: 'Catégorie',
      type: 'relationship',
      relationTo: 'categories',
      required: true,
    },
    { name: 'nombre', label: 'Nombre d’articles', type: 'number', defaultValue: 4, min: 1, max: 24 },
  ],
}

const TexteLibre: Block = {
  slug: 'texteLibre',
  labels: { singular: 'Texte libre', plural: 'Textes libres' },
  fields: [titreBloc, { name: 'contenu', label: 'Contenu', type: 'richText', editor }],
}

const Galerie: Block = {
  slug: 'galerie',
  labels: { singular: 'Galerie / affiches', plural: 'Galeries / affiches' },
  fields: [
    titreBloc,
    {
      name: 'images',
      label: 'Images',
      type: 'array',
      labels: { singular: 'Image', plural: 'Images' },
      fields: [
        { name: 'image', label: 'Image', type: 'upload', relationTo: 'media', required: true },
        {
          name: 'lien',
          label: 'Lien au clic (facultatif)',
          type: 'text',
          admin: { description: 'Adresse web. Si vide, l’image s’ouvre en grand.' },
        },
      ],
    },
    {
      name: 'colonnes',
      label: 'Images par ligne',
      type: 'select',
      defaultValue: '3',
      options: ['2', '3', '4'].map((v) => ({ label: v, value: v })),
    },
  ],
}

export const accueilBlocks = [Bandeau, ArticlesUne, DerniersArticles, CategorieBloc, TexteLibre, Galerie]

export const Accueil: GlobalConfig = {
  slug: 'accueil',
  label: 'Page d’accueil',
  admin: {
    group: 'Organisation du site',
    description:
      'La page d’accueil est faite de blocs. Ajoutez-en avec « Ajouter un bloc », déplacez-les avec la poignée ⋮⋮, puis cliquez sur « Publier ».',
    preview: () => previewUrl('accueil'),
    livePreview: { url: () => previewUrl('accueil') },
  },
  versions: { drafts: { autosave: { interval: 1500 } }, max: 30 },
  access: { read: () => true, update: isEditor, readVersions: isEditor },
  fields: [
    {
      name: 'blocs',
      label: 'Blocs de la page d’accueil',
      type: 'blocks',
      labels: { singular: 'Bloc', plural: 'Blocs' },
      blocks: accueilBlocks,
    },
  ],
}
