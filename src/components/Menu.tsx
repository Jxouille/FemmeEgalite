'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import React, { useEffect, useRef, useState } from 'react'

export type MenuItem = {
  libelle: string
  href: string | null
  externe?: boolean
  enfants: { libelle: string; href: string | null; externe?: boolean }[]
}

function ItemLink({
  item,
  className,
  onNavigate,
}: {
  item: { libelle: string; href: string | null; externe?: boolean }
  className?: string
  onNavigate?: () => void
}) {
  if (!item.href) return <span className={className}>{item.libelle}</span>
  if (item.externe || /^https?:/.test(item.href))
    return (
      <a className={className} href={item.href} target="_blank" rel="noreferrer">
        {item.libelle}
        <span className="sr-only"> (nouvel onglet)</span>
      </a>
    )
  return (
    <Link className={className} href={item.href} onClick={onNavigate}>
      {item.libelle}
    </Link>
  )
}

/** Menu principal : sous-menus dépliables à la souris, au clavier et au doigt. */
export function Menu({ items }: { items: MenuItem[] }) {
  const [ouvert, setOuvert] = useState(false) // menu mobile
  const [sousMenu, setSousMenu] = useState<number | null>(null)
  const pathname = usePathname()
  const navRef = useRef<HTMLElement>(null)

  useEffect(() => {
    setOuvert(false)
    setSousMenu(null)
  }, [pathname])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSousMenu(null)
        setOuvert(false)
      }
    }
    const onClick = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) setSousMenu(null)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('click', onClick)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('click', onClick)
    }
  }, [])

  return (
    <nav className="menu" aria-label="Menu principal" ref={navRef}>
      <button
        className="menu__bouton"
        aria-expanded={ouvert}
        aria-controls="menu-liste"
        onClick={() => setOuvert((o) => !o)}
      >
        <span aria-hidden>{ouvert ? '✕' : '☰'}</span> Menu
      </button>
      <ul id="menu-liste" className={`menu__liste ${ouvert ? 'est-ouvert' : ''}`}>
        {items.map((item, i) => (
          <li
            key={i}
            className={`menu__item ${item.enfants.length ? 'a-enfants' : ''} ${sousMenu === i ? 'est-ouvert' : ''}`}
          >
            {item.enfants.length ? (
              <>
                <button
                  className="menu__lien menu__lien--parent"
                  aria-expanded={sousMenu === i}
                  aria-controls={`sous-menu-${i}`}
                  onClick={() => setSousMenu((s) => (s === i ? null : i))}
                >
                  {item.libelle}
                  <span aria-hidden className="menu__chevron">
                    ▾
                  </span>
                </button>
                <ul id={`sous-menu-${i}`} className="menu__sous">
                  {item.href && (
                    <li>
                      <ItemLink item={{ ...item, libelle: `${item.libelle} — tout voir` }} className="menu__souslien" />
                    </li>
                  )}
                  {item.enfants.map((e, j) => (
                    <li key={j}>
                      <ItemLink item={e} className="menu__souslien" />
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <ItemLink item={item} className="menu__lien" />
            )}
          </li>
        ))}
      </ul>
    </nav>
  )
}
