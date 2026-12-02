import Link from 'next/link'
import React from 'react'
import type { Accueil, Article } from '@/payload-types'
import { categoryWithChildren, findArticles, hrefFromLink, mediaUrl } from '@/lib/data'
import { publicPath } from '@/utilities/preview'
import { ArticleCard, ArticleFil } from './ArticleCard'
import { RichText } from './RichText'

type Bloc = NonNullable<Accueil['blocs']>[number]
type BlocDe<T extends Bloc['blockType']> = Extract<Bloc, { blockType: T }>

function Titre({ children, id }: { children?: React.ReactNode; id?: string }) {
  if (!children) return null
  return (
    <h2 className="bloc__titre" id={id}>
      {children}
    </h2>
  )
}

function Bandeau({ bloc }: { bloc: BlocDe<'bandeau'> }) {
  const img = mediaUrl(bloc.image, 'moyenne')
  const href = hrefFromLink(bloc.bouton)
  return (
    <section className={`bandeau bandeau--${bloc.couleur || 'violet'}`}>
      <div className="bandeau__texte">
        <h2 className="bandeau__titre">{bloc.titre}</h2>
        {bloc.texte && <p>{bloc.texte}</p>}
        {href && bloc.bouton?.libelle && (
          <Link className="bouton" href={href}>
            {bloc.bouton.libelle}
          </Link>
        )}
      </div>
      {img && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          className="bandeau__image"
          src={img}
          alt={typeof bloc.image === 'object' ? bloc.image?.alt || '' : ''}
        />
      )}
    </section>
  )
}

async function ArticlesUne({ bloc }: { bloc: BlocDe<'articlesUne'> }) {
  const choisis = (bloc.articles || []).filter(
    (a): a is Article => typeof a === 'object' && a !== null && (a as Article)._status !== 'draft',
  )
  let epingles: Article[] = []
  if (bloc.inclureEpingles) {
    epingles = (await findArticles({ where: { epingle: { equals: true } }, limit: 12 })).docs
  }
  const vus = new Set<number>()
  const liste = [...choisis, ...epingles].filter((a) => (vus.has(a.id) ? false : (vus.add(a.id), true)))
  if (!liste.length) return null
  return (
    <section className="bloc" aria-labelledby={`bloc-${bloc.id}`}>
      <Titre id={`bloc-${bloc.id}`}>{bloc.titre}</Titre>
      <div className="grille grille--3">
        {liste.map((a) => (
          <ArticleCard key={a.id} article={a} />
        ))}
      </div>
    </section>
  )
}

async function DerniersArticles({ bloc }: { bloc: BlocDe<'derniersArticles'> }) {
  const cat = typeof bloc.categorie === 'object' ? bloc.categorie : null
  const where = cat ? { categories: { in: await categoryWithChildren(cat.id) } } : undefined
  const { docs } = await findArticles({ where, limit: bloc.nombre || 10, depth: 2 })
  if (!docs.length) return null
  return (
    <section className="bloc" aria-labelledby={`bloc-${bloc.id}`}>
      <Titre id={`bloc-${bloc.id}`}>{bloc.titre}</Titre>
      {bloc.affichage === 'cartes' ? (
        <div className="grille grille--3">
          {docs.map((a) => (
            <ArticleCard key={a.id} article={a} />
          ))}
        </div>
      ) : (
        <div className="fil">
          {docs.map((a) => (
            <ArticleFil key={a.id} article={a} />
          ))}
        </div>
      )}
      {bloc.lienTous && (
        <p className="bloc__plus">
          <Link className="bouton bouton--secondaire" href={cat ? publicPath('categories', cat.slug) : '/articles'}>
            Voir tous les articles →
          </Link>
        </p>
      )}
    </section>
  )
}

async function CategorieBloc({ bloc }: { bloc: BlocDe<'categorie'> }) {
  const cat = typeof bloc.categorie === 'object' ? bloc.categorie : null
  if (!cat) return null
  const { docs } = await findArticles({
    where: { categories: { in: await categoryWithChildren(cat.id) } },
    limit: bloc.nombre || 4,
  })
  if (!docs.length) return null
  return (
    <section className="bloc" aria-labelledby={`bloc-${bloc.id}`}>
      <Titre id={`bloc-${bloc.id}`}>{bloc.titre || cat.nom}</Titre>
      <div className="grille grille--4">
        {docs.map((a) => (
          <ArticleCard key={a.id} article={a} />
        ))}
      </div>
      <p className="bloc__plus">
        <Link href={publicPath('categories', cat.slug)}>Tous les articles « {cat.nom} » →</Link>
      </p>
    </section>
  )
}

function TexteLibre({ bloc }: { bloc: BlocDe<'texteLibre'> }) {
  return (
    <section className="bloc bloc--texte">
      <Titre>{bloc.titre}</Titre>
      <RichText data={bloc.contenu} />
    </section>
  )
}

function Galerie({ bloc }: { bloc: BlocDe<'galerie'> }) {
  const images = (bloc.images || []).filter((i) => typeof i.image === 'object' && i.image)
  if (!images.length) return null
  return (
    <section className="bloc" aria-labelledby={bloc.titre ? `bloc-${bloc.id}` : undefined}>
      <Titre id={`bloc-${bloc.id}`}>{bloc.titre}</Titre>
      <ul className={`galerie galerie--${bloc.colonnes || '3'}`}>
        {images.map((i, n) => {
          const m = typeof i.image === 'object' ? i.image : null
          if (!m) return null
          return (
            <li key={n}>
              <a href={i.lien || m.url || '#'} target={i.lien ? '_blank' : undefined} rel="noreferrer">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={mediaUrl(m, 'moyenne') || ''} alt={m.alt || ''} loading="lazy" />
              </a>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export function BlocsAccueil({ blocs }: { blocs: Accueil['blocs'] }) {
  return (
    <>
      {(blocs || []).map((bloc) => {
        switch (bloc.blockType) {
          case 'bandeau':
            return <Bandeau key={bloc.id} bloc={bloc} />
          case 'articlesUne':
            return <ArticlesUne key={bloc.id} bloc={bloc} />
          case 'derniersArticles':
            return <DerniersArticles key={bloc.id} bloc={bloc} />
          case 'categorie':
            return <CategorieBloc key={bloc.id} bloc={bloc} />
          case 'texteLibre':
            return <TexteLibre key={bloc.id} bloc={bloc} />
          case 'galerie':
            return <Galerie key={bloc.id} bloc={bloc} />
          default:
            return null
        }
      })}
    </>
  )
}
