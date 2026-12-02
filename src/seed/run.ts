// Usage : npm run seed   (lit le .env, crée les comptes s'ils n'existent pas)
import { getPayload } from 'payload'
import config from '@payload-config'
import { seedComptes } from './admin'

const payload = await getPayload({ config })
await seedComptes(payload)
process.exit(0)
