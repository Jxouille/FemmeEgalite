import type { Field } from 'payload'

function lexicalText(data: unknown): string {
  const out: string[] = []
  const walk = (n: { text?: string; children?: unknown[] }) => {
    if (typeof n.text === 'string') out.push(n.text)
    if (Array.isArray(n.children)) n.children.forEach((c) => walk(c as typeof n))
  }
  const root = (data as { root?: unknown } | null)?.root
  if (root) walk(root as never)
  return out.join(' ').replace(/\s+/g, ' ').trim()
}

/** Champ caché : texte brut du contenu, recalculé à chaque enregistrement, pour la recherche. */
export const searchTextField: Field = {
  name: 'texteRecherche',
  type: 'textarea',
  admin: { hidden: true },
  hooks: {
    beforeChange: [
      ({ siblingData }) =>
        [siblingData?.titre, siblingData?.resume, lexicalText(siblingData?.contenu)]
          .filter(Boolean)
          .join(' ')
          .slice(0, 20000),
    ],
  },
}
