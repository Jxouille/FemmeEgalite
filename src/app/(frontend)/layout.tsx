import type { Metadata } from 'next'
import Link from 'next/link'
import React from 'react'
import { Apercu } from '@/components/Apercu'
import { Menu, type MenuItem } from '@/components/Menu'
import { getNavigation, getParametres, hrefFromLink, isDraft, mediaUrl } from '@/lib/data'
import './styles.css'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const p = await getParametres()
  const base = process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000'
  const logo = mediaUrl(p.logo)
  return {
    metadataBase: new URL(base),
    title: { default: p.nomSite, template: `%s — ${p.nomSite}` },
    description: p.description || undefined,
    openGraph: {
      siteName: p.nomSite,
      locale: 'fr_FR',
      type: 'website',
      images: logo ? [{ url: logo }] : undefined,
    },
    icons: logo ? { icon: logo } : undefined,
  }
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [p, nav, draft] = await Promise.all([getParametres(), getNavigation(), isDraft()])
  const logo = mediaUrl(p.logo, 'vignette')
  const items: MenuItem[] = (nav.onglets || []).map((o) => ({
    libelle: o.libelle,
    href: hrefFromLink(o),
    externe: Boolean(o.nouvelOnglet),
    enfants: (o.sousOnglets || []).map((s) => ({
      libelle: s.libelle,
      href: hrefFromLink(s),
      externe: Boolean(s.nouvelOnglet),
    })),
  }))
  const facebook = p.reseaux?.find((r) => r.reseau === 'facebook')

  return (
    <html lang="fr">
      <body>
        <a className="lien-evitement" href="#contenu">
          Aller au contenu
        </a>
        {draft && <Apercu />}
        <header className="entete">
          <div className="conteneur entete__haut">
            <Link href="/" className="marque">
              {logo && (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="marque__logo" src={logo} alt="" width={72} height={80} />
              )}
              <span>
                <span className="marque__nom">{p.nomSite}</span>
                {p.slogan && <span className="marque__slogan">{p.slogan}</span>}
              </span>
            </Link>
            <div className="entete__outils">
              <form action="/recherche" role="search" className="recherche-mini">
                <label htmlFor="q-entete" className="sr-only">
                  Rechercher sur le site
                </label>
                <input id="q-entete" name="q" type="search" placeholder="Rechercher…" />
                <button type="submit" aria-label="Lancer la recherche">
                  🔍
                </button>
              </form>
              {facebook && (
                <a className="reseau" href={facebook.url} target="_blank" rel="noreferrer">
                  Facebook<span className="sr-only"> (nouvel onglet)</span>
                </a>
              )}
            </div>
          </div>
          <div className="entete__menu">
            <div className="conteneur">
              <Menu items={items} />
            </div>
          </div>
        </header>
        <main id="contenu" className="conteneur principal" tabIndex={-1}>
          {children}
        </main>
        <footer className="pied">
          <div className="conteneur pied__grille">
            <div>
              <p className="pied__nom">{p.nomSite}</p>
              {p.slogan && <p>{p.slogan}</p>}
              {p.piedDePage && <p>{p.piedDePage}</p>}
            </div>
            <div>
              {p.coordonnees?.email && (
                <p>
                  <a href={`mailto:${p.coordonnees.email}`}>{p.coordonnees.email}</a>
                </p>
              )}
              {p.coordonnees?.telephone && <p>{p.coordonnees.telephone}</p>}
              {p.coordonnees?.adresse && <p className="pre">{p.coordonnees.adresse}</p>}
            </div>
            <ul className="pied__liens">
              {(p.reseaux || []).map((r) => (
                <li key={r.id}>
                  <a href={r.url} target="_blank" rel="noreferrer">
                    {r.reseau === 'x' ? 'X' : r.reseau.charAt(0).toUpperCase() + r.reseau.slice(1)}
                  </a>
                </li>
              ))}
              <li>
                <Link href="/articles">Toutes les actualités</Link>
              </li>
              <li>
                <Link href="/admin">Espace administration</Link>
              </li>
            </ul>
          </div>
        </footer>
      </body>
    </html>
  )
}
