import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)

const nextConfig: NextConfig = {
  output: 'standalone',
  poweredByHeader: false,
  images: {
    localPatterns: [{ pathname: '/api/media/file/**' }],
  },
  async rewrites() {
    return {
      // Anciennes adresses Wifeo (« xxx.php ») → route qui renvoie une redirection 301.
      beforeFiles: [
        { source: '/:ancien((?:.*)\\.php)', destination: '/ancienne-adresse/:ancien' },
        // Anciens liens directs vers les fichiers (images, PDF) → fichier importé dans « Media ».
        { source: '/images/:chemin*', destination: '/ancienne-adresse/images/:chemin*' },
        { source: '/documents/:chemin*', destination: '/ancienne-adresse/documents/:chemin*' },
      ],
      afterFiles: [],
      fallback: [],
    }
  },
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }
    return webpackConfig
  },
  turbopack: { root: path.resolve(dirname) },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
