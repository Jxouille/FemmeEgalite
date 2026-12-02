#!/usr/bin/env python3
"""
Étape 1 — Sauvegarde complète (lecture seule) du site Wifeo katstein.wifeo.com.

- Crawl poli : 1 requête / seconde, user-agent explicite, uniquement le domaine katstein.wifeo.com
  (les liens vers femmes-egalite.org sont ramenés sur katstein.wifeo.com, c'est le même site).
- Les octets bruts sont enregistrés tels quels dans backup/site/ (arborescence d'origine).
- Produit backup/site-map.json et backup/rapport-crawl.json / .md.

Usage : python scripts/backup/crawl.py [--check-external]
"""
from __future__ import annotations

import argparse
import json
import re
import sys
import time
from collections import OrderedDict
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urljoin, urlparse, urlunparse, unquote

import requests
from bs4 import BeautifulSoup

BASE = "http://katstein.wifeo.com/"
HOST = "katstein.wifeo.com"
ALIASES = {"katstein.wifeo.com", "www.femmes-egalite.org", "femmes-egalite.org"}
UA = "FemmesEgaliteBackupBot/1.0 (sauvegarde du site de l'association Femmes Egalite; lecture seule; 1 req/s)"
DELAY = 1.0

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "backup"
SITE = OUT / "site"

session = requests.Session()
session.headers["User-Agent"] = UA
_last = [0.0]


def _one_get(url: str, method: str, **kw) -> requests.Response:
    wait = DELAY - (time.monotonic() - _last[0])
    if wait > 0:
        time.sleep(wait)
    try:
        return session.request(method, url, timeout=30, allow_redirects=True, **kw)
    finally:
        _last[0] = time.monotonic()


def polite_get(url: str, method: str = "GET", retries: int = 0, **kw) -> requests.Response:
    """Requête polie. Sur 503/429 (serveur saturé), patiente puis réessaie (internes uniquement)."""
    attempt = 0
    while True:
        r = _one_get(url, method, **kw)
        if r.status_code not in (429, 503, 502, 504) or attempt >= retries:
            return r
        attempt += 1
        ra = r.headers.get("Retry-After", "")
        pause = int(ra) if ra.isdigit() else 15 * attempt
        print(f"    … HTTP {r.status_code}, nouvelle tentative dans {pause}s", flush=True)
        time.sleep(min(pause, 120))


def decode_html(raw: bytes, header_ct: str | None) -> tuple[str, str]:
    """Décode le HTML sans casser les accents : meta charset, puis UTF-8 strict, puis Windows-1252."""
    candidates = []
    m = re.search(rb'charset=["\']?([A-Za-z0-9_\-]+)', raw[:4096])
    if m:
        candidates.append(m.group(1).decode("ascii").lower())
    if header_ct and "charset=" in header_ct:
        candidates.append(header_ct.split("charset=")[-1].strip().lower())
    candidates += ["utf-8", "cp1252"]
    for enc in candidates:
        enc = {"iso-8859-1": "cp1252", "latin-1": "cp1252", "latin1": "cp1252"}.get(enc, enc)
        try:
            return raw.decode(enc), enc
        except (UnicodeDecodeError, LookupError):
            continue
    return raw.decode("cp1252", errors="replace"), "cp1252?"


def normalize(url: str, base: str) -> str | None:
    """URL absolue, sans fragment. Les alias du domaine sont ramenés sur katstein.wifeo.com."""
    url = (url or "").strip()
    if not url or url.startswith(("#", "javascript:", "mailto:", "tel:", "data:")):
        return None
    absu = urljoin(base, url)
    p = urlparse(absu)
    if p.scheme not in ("http", "https"):
        return None
    netloc = p.netloc.lower()
    if netloc in ALIASES:
        path = p.path or "/"
        return urlunparse(("http", HOST, path, "", p.query, ""))
    return urlunparse((p.scheme, p.netloc, p.path or "/", "", p.query, ""))


def is_internal(url: str) -> bool:
    return urlparse(url).netloc == HOST


def is_page(url: str) -> bool:
    path = urlparse(url).path
    return path in ("", "/") or path.endswith((".php", ".html", ".htm"))


def local_path(url: str) -> Path:
    p = urlparse(url)
    path = unquote(p.path)
    if path in ("", "/"):
        path = "/index.php"
    rel = path.lstrip("/")
    if p.query:
        rel += "__" + re.sub(r"[^A-Za-z0-9_.=-]", "_", p.query)
    return SITE / rel


def page_name(url: str) -> str:
    path = urlparse(url).path.lstrip("/")
    return path or "index.php"


def parse_menu(soup: BeautifulSoup) -> list[dict]:
    """Arborescence du menu Wifeo (rubriques / pages / sous-menus, récursif)."""
    nav = soup.select_one("nav .wifeo_conteneur_menu")
    if not nav:
        return []

    def walk(container) -> list[dict]:
        items = []
        for child in container.find_all("div", recursive=False):
            cls = child.get("class") or []
            a = child.find("a", recursive=False)
            if not a:
                continue
            label = a.get_text(" ", strip=True)
            href = a.get("href", "")
            if "wifeo_rubrique" in cls:
                sub = child.find("div", class_="wifeo_sousmenu", recursive=False)
                items.append({"type": "rubrique", "titre": label, "page": None,
                              "enfants": walk(sub) if sub else []})
            elif "wifeo_pagemenu" in cls or "wifeo_pagesousmenu" in cls:
                url = normalize(href, BASE)
                node = {"type": "page", "titre": label,
                        "page": page_name(url) if url and is_internal(url) else None,
                        "url": url, "enfants": []}
                sub = child.find("div", class_="wifeo_sousmenu", recursive=False)
                if sub:
                    node["enfants"] = walk(sub)
                items.append(node)
            elif "wifeo_sousmenu" in cls:
                items.extend(walk(child))
        return items

    return walk(nav)


def extract_refs(soup: BeautifulSoup, base: str):
    """Renvoie (liens, medias) : liens <a>, médias (img, iframe, embed, object, css)."""
    links, medias = OrderedDict(), OrderedDict()
    for a in soup.find_all("a", href=True):
        u = normalize(a["href"], base)
        if u:
            links.setdefault(u, a.get_text(" ", strip=True)[:120])
    for tag, attr in (("img", "src"), ("iframe", "src"), ("embed", "src"), ("source", "src"),
                      ("object", "data"), ("link", "href"), ("script", "src")):
        for el in soup.find_all(tag):
            v = el.get(attr)
            if not v:
                continue
            if tag == "link" and not any(r in (el.get("rel") or []) for r in
                                         ("stylesheet", "icon", "shortcut", "SHORTCUT", "ICON")):
                rel = " ".join(el.get("rel") or []).lower()
                if "icon" not in rel and "stylesheet" not in rel:
                    continue
            u = normalize(v, base)
            if u:
                medias.setdefault(u, tag)
    # images de fond en style inline
    for el in soup.find_all(style=True):
        for m in re.finditer(r"url\(['\"]?([^'\")]+)", el["style"]):
            u = normalize(m.group(1), base)
            if u:
                medias.setdefault(u, "css-bg")
    for el in soup.find_all(background=True):
        u = normalize(el["background"], base)
        if u:
            medias.setdefault(u, "background")
    return links, medias


def css_refs(css: str, base: str) -> list[str]:
    out = []
    for m in re.finditer(r"url\(\s*['\"]?([^'\")]+)['\"]?\s*\)", css):
        u = normalize(m.group(1), base)
        if u:
            out.append(u)
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--check-external", action="store_true",
                    help="vérifie aussi les liens externes (HEAD/GET, 1 req/s)")
    ap.add_argument("--reprendre", action="store_true",
                    help="réutilise les fichiers déjà sauvegardés et ne retélécharge que les manquants "
                         "(plus lentement : 3 s entre les requêtes)")
    args = ap.parse_args()
    global DELAY
    if args.reprendre:
        DELAY = 3.0
    previous_ext = {}
    if args.reprendre and (OUT / "rapport-crawl.json").exists():
        old = json.loads((OUT / "rapport-crawl.json").read_text(encoding="utf-8"))
        previous_ext = {e["url"]: e for e in old.get("liens_externes", []) if "status" in e}

    SITE.mkdir(parents=True, exist_ok=True)
    started = datetime.now(timezone.utc).isoformat()

    pages: "OrderedDict[str, dict]" = OrderedDict()
    page_queue = [BASE + "index.php"]
    queued = set(page_queue)
    resources: dict[str, dict] = {}   # url interne -> {status, path, bytes, type, referents}
    external: dict[str, dict] = {}    # url externe -> {kind, referents}
    failures: list[dict] = []
    menu = []

    def note_external(u, kind, ref):
        e = external.setdefault(u, {"kind": kind, "referents": []})
        if ref not in e["referents"]:
            e["referents"].append(ref)

    def note_resource(u, ref):
        r = resources.setdefault(u, {"referents": []})
        if ref not in r["referents"]:
            r["referents"].append(ref)

    # --- pages HTML ---
    while page_queue:
        url = page_queue.pop(0)
        print(f"[page] {url}", flush=True)
        try:
            cached = local_path(url)
            if args.reprendre and cached.exists():
                r = requests.Response()
                r.status_code, r._content, r.url = 200, cached.read_bytes(), url
                r.headers["content-type"] = "text/html"
            else:
                r = polite_get(url, retries=3)
        except requests.RequestException as e:
            failures.append({"url": url, "kind": "page", "error": str(e)})
            pages[url] = {"url": url, "page": page_name(url), "status": None, "error": str(e)}
            continue
        final = normalize(r.url, BASE) or url
        info = {"url": url, "page": page_name(url), "status": r.status_code}
        if final != url:
            info["redirige_vers"] = final
        if r.status_code != 200 or "html" not in r.headers.get("content-type", "html"):
            info["error"] = f"HTTP {r.status_code}"
            failures.append({"url": url, "kind": "page", "error": f"HTTP {r.status_code}"})
            pages[url] = info
            continue
        dest = local_path(url)
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(r.content)
        html, enc = decode_html(r.content, r.headers.get("content-type"))
        soup = BeautifulSoup(html, "lxml")
        if not menu:
            menu = parse_menu(soup)
            for node in iter_nodes(menu):
                u = node.get("url")
                if u and is_internal(u) and is_page(u) and u not in queued:
                    queued.add(u)
                    page_queue.append(u)
        title = soup.title.get_text(strip=True) if soup.title else ""
        # références du contenu uniquement (hors menu) pour la carte, mais on suit tout
        corps = soup.select_one(".content_corps") or soup.body or soup
        links, medias = extract_refs(corps, url)
        all_links, all_medias = extract_refs(soup, url)
        info.update({
            "titre": title,
            "encodage": enc,
            "fichier": str(dest.relative_to(OUT)),
            "octets": len(r.content),
            "liens": [{"url": u, "texte": t, "interne": is_internal(u)} for u, t in links.items()],
            "medias": [{"url": u, "balise": k, "interne": is_internal(u)} for u, k in medias.items()],
        })
        pages[url] = info

        for u in list(all_links) + list(all_medias):
            if is_internal(u):
                if is_page(u):
                    if u not in queued:
                        queued.add(u)
                        page_queue.append(u)
                else:
                    note_resource(u, page_name(url))
            else:
                kind = all_medias.get(u) or "lien"
                note_external(u, kind, page_name(url))

    # favicon / logo connus même s'ils ne sont pas référencés
    for extra in ("favicon.ico", "format.css"):
        resources.setdefault(BASE + extra, {"referents": ["(racine)"]})

    # --- ressources internes (images, pdf, css...) ---
    todo = list(resources)
    seen = set()
    while todo:
        u = todo.pop(0)
        if u in seen:
            continue
        seen.add(u)
        res = resources[u]
        cached = local_path(u)
        if args.reprendre and cached.exists() and cached.stat().st_size > 0:
            res.update({"status": 200, "fichier": str(cached.relative_to(OUT)),
                        "octets": cached.stat().st_size, "type": "(déjà sauvegardé)"})
            if u.endswith(".css"):
                for cu in css_refs(cached.read_text(encoding="utf-8", errors="replace"), u):
                    if is_internal(cu):
                        note_resource(cu, page_name(u))
                        if cu not in seen:
                            todo.append(cu)
            continue
        print(f"[media] {u}", flush=True)
        try:
            r = polite_get(u, retries=3)
        except requests.RequestException as e:
            res.update({"status": None, "error": str(e)})
            failures.append({"url": u, "kind": "media", "error": str(e), "referents": res["referents"]})
            continue
        res["status"] = r.status_code
        res["type"] = r.headers.get("content-type")
        if r.status_code != 200 or ("text/html" in (res["type"] or "") and not u.endswith((".php", ".html"))):
            res["error"] = f"HTTP {r.status_code}" if r.status_code != 200 else "HTML renvoyé à la place du fichier"
            if not u.endswith("favicon.ico"):
                failures.append({"url": u, "kind": "media", "error": res["error"], "referents": res["referents"]})
            continue
        dest = local_path(u)
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(r.content)
        res["fichier"] = str(dest.relative_to(OUT))
        res["octets"] = len(r.content)
        if u.endswith(".css") or "text/css" in (res["type"] or ""):
            for cu in css_refs(r.content.decode("utf-8", errors="replace"), u):
                if is_internal(cu):
                    note_resource(cu, page_name(u))
                    if cu not in seen:
                        todo.append(cu)
                else:
                    note_external(cu, "css", page_name(u))

    # --- liens externes (optionnel) ---
    if args.check_external:
        for u, e in external.items():
            if e["kind"] in ("script", "link"):
                continue  # bibliothèques JS/CSS Wifeo, inutiles
            if u in previous_ext:
                e["status"] = previous_ext[u].get("status")
                if previous_ext[u].get("error"):
                    e["error"] = previous_ext[u]["error"]
                continue
            print(f"[externe] {u}", flush=True)
            try:
                r = polite_get(u, method="HEAD")
                if r.status_code in (403, 405, 400, 501) or r.status_code >= 500:
                    r = polite_get(u, stream=True)
                    r.close()
                e["status"] = r.status_code
            except requests.RequestException as ex:
                e["status"] = None
                e["error"] = type(ex).__name__

    # --- carte du site ---
    menu_pos = {}
    for i, node in enumerate(menu):
        annotate(node, None, i, menu_pos)
    site_pages = []
    for url, info in pages.items():
        pos = menu_pos.get(info["page"])
        info["menu"] = pos or {"dansMenu": False}
        site_pages.append(info)

    sitemap = {
        "source": BASE,
        "genere_le": datetime.now(timezone.utc).isoformat(),
        "menu": menu,
        "pages": site_pages,
        "ressources": [{"url": u, **r} for u, r in sorted(resources.items())],
    }
    (OUT / "site-map.json").write_text(json.dumps(sitemap, ensure_ascii=False, indent=2), encoding="utf-8")

    dead_internal = [f for f in failures]
    dead_external = [{"url": u, **e} for u, e in external.items()
                     if "status" in e and (e["status"] is None or e["status"] >= 400)]
    report = {
        "debut": started,
        "fin": datetime.now(timezone.utc).isoformat(),
        "pages_ok": sum(1 for p in site_pages if p.get("status") == 200),
        "pages_total": len(site_pages),
        "ressources_ok": sum(1 for r in resources.values() if r.get("fichier")),
        "ressources_total": len(resources),
        "octets_total": sum(r.get("octets", 0) for r in resources.values())
                        + sum(p.get("octets", 0) for p in site_pages),
        "echecs_internes": dead_internal,
        "liens_externes": [{"url": u, **e} for u, e in sorted(external.items())],
        "liens_externes_morts": dead_external,
    }
    (OUT / "rapport-crawl.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    write_md_report(report)
    print(f"\nPages : {report['pages_ok']}/{report['pages_total']}  "
          f"Ressources : {report['ressources_ok']}/{report['ressources_total']}  "
          f"Échecs internes : {len(dead_internal)}  Externes morts : {len(dead_external)}")
    return 0


def iter_nodes(nodes):
    for n in nodes:
        yield n
        yield from iter_nodes(n.get("enfants", []))


def annotate(node, parent, order, acc):
    if node.get("page"):
        acc[node["page"]] = {
            "dansMenu": True,
            "parent": parent,
            "ordre": order,
            "titreMenu": node["titre"],
            "enfants": [c.get("page") or c["titre"] for c in node.get("enfants", [])],
        }
    label = node.get("page") or node["titre"]
    for i, c in enumerate(node.get("enfants", [])):
        annotate(c, label, i, acc)


def write_md_report(rep):
    L = ["# Rapport de sauvegarde du site Wifeo", "",
         f"- Début : {rep['debut']}", f"- Fin : {rep['fin']}",
         f"- Pages HTML : {rep['pages_ok']} / {rep['pages_total']}",
         f"- Fichiers (images, PDF, CSS…) : {rep['ressources_ok']} / {rep['ressources_total']}",
         f"- Volume total : {rep['octets_total'] / 1e6:.1f} Mo", ""]
    L += ["## Échecs / liens internes morts", ""]
    if rep["echecs_internes"]:
        L += ["| URL | Erreur | Cité par |", "|---|---|---|"]
        for f in rep["echecs_internes"]:
            L.append(f"| {f['url']} | {f['error']} | {', '.join(f.get('referents', []))[:200]} |")
    else:
        L.append("Aucun.")
    L += ["", "## Liens externes morts", ""]
    if rep["liens_externes_morts"]:
        L += ["| URL | Statut | Cité par |", "|---|---|---|"]
        for e in rep["liens_externes_morts"]:
            L.append(f"| {e['url']} | {e.get('status') or e.get('error')} | {', '.join(e['referents'])[:200]} |")
    else:
        L.append("Aucun (ou non vérifiés).")
    L += ["", "## Tous les liens / médias externes", "",
          "| URL | Type | Statut | Cité par |", "|---|---|---|---|"]
    for e in rep["liens_externes"]:
        L.append(f"| {e['url']} | {e['kind']} | {e.get('status', '')} | {', '.join(e['referents'])[:150]} |")
    (OUT / "rapport-crawl.md").write_text("\n".join(L) + "\n", encoding="utf-8")


if __name__ == "__main__":
    sys.exit(main())
