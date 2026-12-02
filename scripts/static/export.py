#!/usr/bin/env python3
"""
Export statique du site public (démo GitHub Pages).

Parcourt le site qui tourne (par défaut http://localhost:3000) comme un visiteur, enregistre chaque page
en HTML statique, télécharge CSS, images et PDF, et adapte les liens au sous-dossier GitHub Pages.

- Pas d'administration (elle a besoin du serveur) : les liens vers /admin mènent à une page d'explication.
- Recherche : index JSON + petit script (sans serveur).
- Pagination « ?page=N » → dossiers « /page/N/ ».
- Anciennes adresses Wifeo « xxx.php » → page de redirection.
- Pages marquées « noindex » : c'est une démo, elle ne doit pas être référencée par Google.

Usage : python scripts/static/export.py --base /FemmeEgalite --site https://jxouille.github.io/FemmeEgalite
"""
from __future__ import annotations

import argparse
import json
import re
import shutil
from pathlib import Path
from urllib.parse import parse_qs, urlencode, urljoin, urlparse

import requests
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[2]
HERE = Path(__file__).resolve().parent

ap = argparse.ArgumentParser()
ap.add_argument("--source", default="http://localhost:3000")
ap.add_argument("--base", default="/FemmeEgalite", help="sous-dossier de publication (« » pour la racine)")
ap.add_argument("--site", default="https://jxouille.github.io/FemmeEgalite", help="adresse publique de la démo")
ap.add_argument("--out", default=str(ROOT / "build" / "static"))
args = ap.parse_args()

SRC = args.source.rstrip("/")
BASE = args.base.rstrip("/")
SITE = args.site.rstrip("/")
OUT = Path(args.out)
S = requests.Session()
S.headers["User-Agent"] = "FemmesEgaliteExportStatique/1.0"

EXCLUS = ("/admin", "/api/users", "/api/graphql", "/apercu", "/ancienne-adresse", "/_next/image")


def cle(url: str) -> str | None:
    """Clé canonique d'une page interne : chemin + ?page=N éventuel. None si externe / à ignorer."""
    try:
        p = urlparse(urljoin(SRC + "/", url))
    except ValueError:
        return None
    if p.netloc and p.netloc != urlparse(SRC).netloc:
        return None
    path = p.path or "/"
    if not path.startswith("/"):
        return None
    if path.startswith(EXCLUS) or path.endswith(".php"):
        return None
    page = parse_qs(p.query).get("page", [None])[0]
    if path.startswith("/recherche"):
        return "/recherche"
    return path + (f"?page={page}" if page and page != "1" else "")


def chemin_sortie(k: str) -> str:
    """'/articles?page=2' → 'articles/page/2/index.html' ; '/' → 'index.html'."""
    path, _, q = k.partition("?page=")
    path = path.strip("/")
    parts = [x for x in [path, f"page/{q}" if q else ""] if x]
    return ("/".join(parts) + "/index.html") if parts else "index.html"


def url_publique(k: str) -> str:
    path, _, q = k.partition("?page=")
    path = path.rstrip("/")
    return f"{BASE}{path}/" + (f"page/{q}/" if q else "") if path else f"{BASE}/" + (f"page/{q}/" if q else "")


def est_fichier(path: str) -> bool:
    return path.startswith(("/api/media/file/", "/_next/static/")) or bool(
        re.search(r"\.(css|png|jpe?g|gif|webp|svg|ico|pdf|docx?|odt|xlsx?|woff2?)$", path, re.I))


fichiers: set[str] = set()


def reecrire(valeur: str) -> str:
    """Adapte une URL interne au site statique ; laisse les URL externes intactes."""
    if not valeur:
        return valeur
    v = valeur.strip()
    if v.startswith(SRC):
        v = v[len(SRC):] or "/"
    if not v.startswith("/") or v.startswith("//"):
        return valeur
    p = urlparse(v)
    if est_fichier(p.path):
        fichiers.add(p.path)
        return BASE + p.path
    if p.path.startswith("/admin"):
        return f"{BASE}/admin-demo/connexion/"
    if p.path.startswith("/recherche"):
        q = parse_qs(p.query).get("q", [None])[0]
        return f"{BASE}/recherche/" + (f"?{urlencode({'q': q})}" if q else "")
    if p.path.endswith(".php"):
        return f"{BASE}{p.path}/"
    k = cle(v)
    return url_publique(k) + (f"#{p.fragment}" if p.fragment else "") if k else valeur


BANDEAU = (
    '<div class="demo-bandeau" role="note">Version de démonstration du futur site — '
    f'<a href="{BASE}/admin-demo/connexion/">découvrir l’espace d’administration</a></div>'
)


def transformer(html: str, k: str) -> tuple[str, list[str]]:
    soup = BeautifulSoup(html, "lxml")
    liens = []
    # scripts Next.js : inutiles sans serveur
    for t in soup.find_all("script"):
        t.decompose()
    for t in soup.find_all("link"):
        rel = " ".join(t.get("rel") or [])
        if t.get("as") == "script" or "modulepreload" in rel or "expect" in rel:
            t.decompose()
    for t in soup.find_all(["a", "link"], href=True):
        if t.name == "a":
            kk = cle(t["href"])
            if kk:
                liens.append(kk)
        t["href"] = reecrire(t["href"])
    for t in soup.find_all(["img", "source", "iframe", "object", "embed"]):
        for attr in ("src", "data"):
            if t.get(attr):
                t[attr] = reecrire(t[attr])
    for t in soup.find_all("form", action=True):
        t["action"] = reecrire(t["action"])
    for t in soup.find_all("meta", content=True):
        c = t["content"]
        if c.startswith(SRC) or (t.get("property", "").startswith("og:") and c.startswith("/")):
            path = c[len(SRC):] if c.startswith(SRC) else c
            t["content"] = SITE + reecrire(path)[len(BASE):]
    head = soup.head
    if head:
        head.append(soup.new_tag("meta", attrs={"name": "robots", "content": "noindex, nofollow"}))
        head.append(soup.new_tag("link", rel="stylesheet", href=f"{BASE}/demo.css"))
    if soup.body:
        soup.body.insert(0, BeautifulSoup(BANDEAU, "lxml").div)
        s = soup.new_tag("script", src=f"{BASE}/demo.js", defer=True)
        s["data-base"] = BASE
        soup.body.append(s)
    return "<!DOCTYPE html>\n" + str(soup.html), liens


def ecrire(rel: str, contenu: bytes | str):
    dest = OUT / rel
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_bytes(contenu.encode("utf-8") if isinstance(contenu, str) else contenu)


def main():
    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir(parents=True)

    # --- pages HTML
    a_faire = ["/", "/articles", "/recherche"]
    sm = S.get(SRC + "/sitemap.xml", timeout=60).text
    a_faire += [cle(u) for u in re.findall(r"<loc>([^<]+)</loc>", sm) if cle(u)]
    vues: set[str] = set()
    while a_faire:
        k = a_faire.pop(0)
        if k in vues:
            continue
        vues.add(k)
        if not k.startswith("/") or not re.fullmatch(r"[\w\-./%~?=&]+", k):
            print(f"  lien ignoré (mal formé) : {k!r}")
            continue
        try:
            r = S.get(SRC + k, timeout=120, allow_redirects=False)
        except requests.RequestException as e:
            print(f"  erreur {k} : {e}")
            continue
        if r.status_code != 200 or "text/html" not in r.headers.get("content-type", ""):
            print(f"  ignoré {k} (HTTP {r.status_code})")
            continue
        html, liens = transformer(r.text, k)
        ecrire(chemin_sortie(k), html)
        for l in liens:
            if l not in vues:
                a_faire.append(l)
    print(f"Pages : {len(vues)}")

    # --- page 404
    r = S.get(SRC + "/page-introuvable-demo", timeout=60)
    ecrire("404.html", transformer(r.text, "/404")[0])

    # (l'administration est copiée ensuite par scripts/static/admin-demo.mjs)

    # --- anciennes adresses Wifeo (.php) → redirection
    sitemap_wifeo = json.loads((ROOT / "backup" / "site-map.json").read_text(encoding="utf-8"))
    n = 0
    for p in sitemap_wifeo["pages"]:
        page = p["page"]
        r = S.get(f"{SRC}/{page}", timeout=60, allow_redirects=False)
        loc = r.headers.get("location")
        if r.status_code in (301, 308) and loc:
            cible = reecrire(urlparse(loc).path + (("?" + urlparse(loc).query) if urlparse(loc).query else ""))
            ecrire(f"{page}/index.html",
                   f'<!DOCTYPE html><meta charset="utf-8"><meta name="robots" content="noindex">'
                   f'<meta http-equiv="refresh" content="0; url={cible}"><link rel="canonical" href="{cible}">'
                   f'<p>Cette page a déménagé : <a href="{cible}">{cible}</a></p>')
            n += 1
    print(f"Redirections d’anciennes adresses : {n}")

    # --- index de recherche
    index = []
    for coll, prefixe in (("articles", "/articles/"), ("pages", "/")):
        r = S.get(f"{SRC}/api/{coll}", params={"limit": 2000, "depth": 0, "sort": "-datePublication" if coll == "articles" else "titre"}, timeout=120)
        for d in r.json().get("docs", []):
            index.append({
                "t": d.get("titre", ""),
                "u": f"{BASE}{prefixe}{d['slug']}/",
                "d": (d.get("datePublication") or "")[:10],
                "x": (d.get("texteRecherche") or "")[:3000],
                "p": coll == "pages",
            })
    ecrire("search-index.json", json.dumps(index, ensure_ascii=False))
    print(f"Index de recherche : {len(index)} entrées")

    # --- fichiers (CSS, images, PDF)
    ok = 0
    for path in sorted(fichiers):
        r = S.get(SRC + path, timeout=120)
        if r.status_code == 200:
            ecrire(path.lstrip("/"), r.content)
            ok += 1
        else:
            print(f"  fichier manquant {path} (HTTP {r.status_code})")
    print(f"Fichiers : {ok}/{len(fichiers)}")

    # --- éléments propres à la démo
    shutil.copy(HERE / "demo.js", OUT / "demo.js")
    shutil.copy(HERE / "demo.css", OUT / "demo.css")
    ecrire(".nojekyll", "")  # sinon GitHub Pages ignore le dossier _next
    ecrire("robots.txt", "User-agent: *\nDisallow: /\n")
    taille = sum(f.stat().st_size for f in OUT.rglob("*") if f.is_file())
    print(f"Export terminé dans {OUT} ({taille / 1e6:.1f} Mo)")


if __name__ == "__main__":
    main()
