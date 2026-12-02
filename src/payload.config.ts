import { postgresAdapter } from '@payloadcms/db-postgres'
import { fr } from '@payloadcms/translations/languages/fr'
import path from 'path'
import { buildConfig } from 'payload'
import sharp from 'sharp'
import { fileURLToPath } from 'url'

import { Articles } from './collections/Articles'
import { Categories } from './collections/Categories'
import { Media } from './collections/Media'
import { Pages } from './collections/Pages'
import { Users } from './collections/Users'
import { editor } from './fields/richText'
import { Accueil } from './globals/Accueil'
import { Navigation } from './globals/Navigation'
import { Parametres } from './globals/Parametres'
import { migrations } from './migrations'
import { seedComptes } from './seed/admin'
import { planifierNettoyage } from './seed/nettoyage'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  serverURL: process.env.NEXT_PUBLIC_SERVER_URL || '',
  admin: {
    user: Users.slug,
    importMap: { baseDir: path.resolve(dirname) },
    meta: {
      title: 'Administration',
      titleSuffix: ' — Femmes Égalité',
      icons: [{ rel: 'icon', type: 'image/png', url: '/logo-femmes-egalite.png' }],
      openGraph: { siteName: 'Femmes Égalité — administration' },
    },
    components: {
      beforeDashboard: ['/components/admin/Bienvenue#Bienvenue'],
      afterNavLinks: ['/components/admin/GuideNavLink#GuideNavLink'],
      graphics: {
        Logo: '/components/admin/Marque#Logo',
        Icon: '/components/admin/Marque#Icone',
      },
      views: {
        guide: {
          Component: '/components/admin/GuideView#GuideView',
          path: '/guide',
          meta: { title: 'Guide d’utilisation' },
        },
      },
    },
    livePreview: {
      breakpoints: [
        { label: 'Téléphone', name: 'mobile', width: 375, height: 667 },
        { label: 'Tablette', name: 'tablette', width: 768, height: 1024 },
        { label: 'Ordinateur', name: 'ordinateur', width: 1440, height: 900 },
      ],
    },
    dateFormat: 'd MMMM yyyy',
  },
  i18n: {
    supportedLanguages: { fr },
    fallbackLanguage: 'fr',
  },
  collections: [Articles, Pages, Categories, Media, Users],
  globals: [Accueil, Navigation, Parametres],
  editor,
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
  // Postgres aujourd'hui. Pour passer à SQLite : remplacer par sqliteAdapter (@payloadcms/db-sqlite),
  // aucun autre code ne dépend de Postgres (voir DECISIONS.md).
  db: postgresAdapter({
    pool: { connectionString: process.env.DATABASE_URL || '' },
    // Le schéma évolue uniquement via les migrations (src/migrations), y compris en développement.
    push: false,
    // En production, les migrations sont appliquées automatiquement au démarrage.
    prodMigrations: migrations,
  }),
  sharp,
  upload: { limits: { fileSize: 50_000_000 } },
  onInit: async (payload) => {
    await seedComptes(payload)
    // pas de tâche de fond pendant les commandes en ligne (migrations, génération de types…)
    if (process.env.NEXT_RUNTIME || process.env.NODE_ENV === 'production') planifierNettoyage(payload)
  },
})
