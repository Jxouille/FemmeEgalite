import type { Field, FieldHook } from 'payload'
import { slugify } from '../utilities/slugify'

/**
 * Champ « slug » rempli automatiquement depuis un autre champ (le titre) s'il est vide.
 * L'unicité est garantie en ajoutant -2, -3… si besoin.
 */
export const slugField = (fromField: string, collection: string): Field => {
  const hook: FieldHook = async ({ value, data, req, originalDoc, operation }) => {
    let base = slugify(typeof value === 'string' && value ? value : String(data?.[fromField] ?? ''))
    if (!base) base = `${collection}-${Date.now()}`
    if (operation !== 'create' && originalDoc?.slug === base) return base
    let candidate = base
    for (let i = 2; i < 200; i++) {
      const existing = await req.payload.find({
        collection: collection as 'articles',
        where: { slug: { equals: candidate } },
        limit: 1,
        depth: 0,
        draft: true,
        pagination: false,
        req,
        overrideAccess: true,
      })
      const other = existing.docs.find((d) => String(d.id) !== String(originalDoc?.id ?? ''))
      if (!other) return candidate
      candidate = `${base}-${i}`
    }
    return `${base}-${Date.now()}`
  }

  return {
    name: 'slug',
    label: "Adresse de la page (slug)",
    type: 'text',
    index: true,
    unique: true,
    admin: {
      position: 'sidebar',
      description:
        "Fin de l'adresse web, créée automatiquement à partir du titre. Vous pouvez la laisser vide.",
    },
    hooks: { beforeValidate: [hook] },
  }
}
