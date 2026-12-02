#!/usr/bin/env python3
"""
Étape 2 — Extraction et découpage du contenu Wifeo sauvegardé (backup/) en contenus propres.

Entrée  : backup/site-map.json + backup/site/*.php
Sortie  : migration/contenus.json, migration/rapport.csv

Règles de classement : voir DECISIONS.md (et les constantes ci-dessous).
Usage : python scripts/migration/extract.py
"""
from __future__ import annotations

import csv
import hashlib
import json
import re
import unicodedata
from copy import copy
from datetime import date, timedelta
from pathlib import Path
from urllib.parse import urljoin, urlparse

from bs4 import BeautifulSoup, Comment, NavigableString, Tag

ROOT = Path(__file__).resolve().parents[2]
BACKUP = ROOT / "backup"
SITE = BACKUP / "site"
OUT = ROOT / "migration"
BASE = "http://katstein.wifeo.com/"
DATE_CRAWL = date(2026, 12, 2)

FEED_PAGES = ["index.php", "page-2.php", "page-3.php", "page-4.php"]

# ---------------------------------------------------------------- classement
# Pages fixes : informations permanentes (rubriques institutionnelles + textes de référence).
PAGES_FIXES = {
    "notre-plate-forme.php", "de-la-coordination-lorganisation.php",
    "notre-journal.php", "sabonner.php", "anciens-numros.php", "supplment.php",
    "nous-contacter-en-ligne.php", "nos-permanences.php", "adresses-des-comits.php",
    "histoire-du-8-mars.php", "clara-zetkin.php", "citations-de-clara-zetkin.php",
}
# Rubriques du menu dont les sous-pages sont toutes des pages fixes : pas de catégorie créée
# pour elles, sauf « Le journal Egalité » qui sert aussi aux actualités sur la revue.
RUBRIQUES_SANS_CATEGORIE = {"L'Organisation de Femmes Egalité", "Contacts"}
# Rubriques thématiques : chaque sous-page devient aussi une sous-catégorie (réutilisable).
RUBRIQUES_THEMATIQUES = {"Mobilisations", "Femmes du monde"}
SOUS_PAGES_NON_THEMATIQUES = {"archives.php"}

NOMS_CATEGORIES = {  # libellé du menu → nom propre de la catégorie
    "Le journal Egalité": "Journal Égalité",
    "Positions et Communiqués": "Positions et communiqués",
    "Fête de l'Humanité": "Fête de l'Humanité",
    "8 mars - Journée Internationale des Femmes": "8 mars",
    "Salarié.e.s Commerce et Services": "Salarié·es du commerce et des services",
    "Ordonnances Macron": "Ordonnances Macron",
    "Loi El Khomri": "Loi El Khomri",
    "Pour l'augmentation des salaires dans les métiers féminisés": "Salaires des métiers féminisés",
    "Campagne contre l'austérité": "Contre l'austérité",
    "Campagne des travailleurs-ses sans-papiers": "Travailleuses sans-papiers",
    "Travailleuses, syndicalistes en lutte": "Travailleuses et syndicalistes en lutte",
    "Droits des Femmes": "Droits des femmes",
    "Front de Gauche": "Front de Gauche",
    "Vive l'APL": "Logement et APL",
}
CATEGORIE_DEFAUT = "Actualités"

TITRES = {  # titres plus explicites que le libellé du menu
    "notre-journal.php": "Le journal Égalité",
    "pc-2018.php": "Positions et communiqués 2018",
    "pc-2017.php": "Positions et communiqués 2017",
    "fh-2017.php": "Fête de l'Humanité 2017",
    "photos-egalite.php": "Fête de l'Humanité 2016",
    "archives.php": "Archives des mobilisations",
    "supplment.php": "Autres publications",
    "anciens-numros.php": "Anciens numéros d'Égalité",
    "sabonner.php": "S'abonner au journal Égalité",
    "notre-plate-forme.php": "Notre plateforme",
    "elkhomri2.php": "Loi El Khomri (suite)",
    "palestine.php": "Palestine",
    "afrique.php": "Femmes d'Afrique",
    "asie.php": "Femmes d'Asie",
    "amerique-latine.php": "Femmes d'Amérique latine",
}

# Mots-clés → catégorie proposée pour les actualités de l'accueil (texte sans accents, minuscules).
MOTS_CLES = [
    ("Palestine", ["palestin", "gaza", "israel", "genocid", "afps"]),
    ("8 mars", ["8 mars", "8mars", "journee internationale des femmes", "journee internationale de lutte des femmes"]),
    ("Violences faites aux femmes", ["violence", "vss", "feminicide", "25 novembre", "25nov", "agression", "viol "]),
    ("Travailleuses sans-papiers", ["sans papiers", "sans-papiers", "regularis", "migrant", "titre de sejour", "sejour irregulier"]),
    ("Journal Égalité", ["egalite n", "n°1", "n° 1", "notre revue", "abonn", "vient de paraitre"]),
    ("Fête de l'Humanité", ["fete de l'huma", "fete de l huma", "fh26", "fh 20", "fh20"]),
    ("Positions et communiqués", ["communique", "position", "positon", "declaration", "cp-", "signataire"]),
    ("Amérique Latine", ["venezuela", "amerique latine", "cuba", "bresil", "perou"]),
    ("Afrique", ["afrique", "tunisie", "maroc", "algerie", "senegal", "mali"]),
    ("Femmes du monde", ["iran", "liban", "kurd", "ukraine", "afghan", "internationale avec les femmes"]),
    ("Salaires des métiers féminisés", ["salaire", "metiers feminises", "egalite salariale"]),
    ("Droits des femmes", ["avortement", "ivg", "planning familial", "droits des femmes", "contraception"]),
    ("Contre l'austérité", ["austerite", "budget", "retraite", "securite sociale", "services publics", "hopita"]),
    ("Travailleuses et syndicalistes en lutte", ["greve", "greviste", "syndica", "licenciement", "cgt"]),
    ("Logement et APL", ["apl", "logement", "expulsion", "dal "]),
    ("Loi El Khomri", ["el khomri", "loi travail"]),
    ("Ordonnances Macron", ["ordonnances"]),
    ("Mobilisations", ["manifestation", "rassemblement", "marche", "mobilis", "1er mai", "1mai", "petition"]),
]

MOIS = {
    "janvier": 1, "fevrier": 2, "mars": 3, "avril": 4, "mai": 5, "juin": 6, "juillet": 7,
    "aout": 8, "septembre": 9, "octobre": 10, "novembre": 11, "decembre": 12,
}
MOIS_ABR = {
    "jan": 1, "janv": 1, "fev": 2, "fevr": 2, "mars": 3, "mar": 3, "avr": 4, "avril": 4, "mai": 5,
    "juin": 6, "juil": 7, "aout": 8, "sept": 9, "sep": 9, "oct": 10, "nov": 11, "dec": 12,
}

# Images décoratives ou externes sans intérêt (icônes, flèches, vignettes Google)
DECORATIF = re.compile(
    r"(icone-gif\.com|F_icon\.svg|encrypted-tbn|gstatic\.com|facebook\.com/rsrc|www\.wifeo\.com/|"
    r"/fleche|smiley|puce|bullet)", re.I)

BLOCK_TAGS = {"p", "div", "td", "th", "tr", "table", "tbody", "thead", "center", "section", "article",
              "blockquote", "h1", "h2", "h3", "h4", "h5", "h6", "ul", "ol", "li", "dl", "dt", "dd",
              "form", "fieldset", "figure", "figcaption", "pre", "address", "header", "footer", "nav"}


def sans_accents(s: str) -> str:
    return "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn")


def norm(s: str) -> str:
    s = s.replace("’", "'").replace("‘", "'").replace("\xa0", " ").replace("œ", "oe").replace("Œ", "oe")
    return re.sub(r"\s+", " ", sans_accents(s).lower()).strip()


def slugify(s: str) -> str:
    s = sans_accents(s).lower().replace("œ", "oe")
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")[:80].rstrip("-")


def texte_propre(s: str) -> str:
    s = s.replace("\xa0", " ").replace("​", "")
    return re.sub(r"[ \t\r\f\v]+", " ", s)


# ---------------------------------------------------------------- dates
def _safe_date(y, m, d):
    try:
        return date(y, m, d)
    except ValueError:
        return None


def dates_texte(txt: str):
    """Dates trouvées dans un texte : liste de (date|None, annee_connue, position, type)."""
    t = norm(txt)
    out = []
    mois_re = "|".join(MOIS)
    for m in re.finditer(rf"\b(\d{{1,2}})(?:er)?\s+({mois_re})\s+(\d{{4}})\b", t):
        d = _safe_date(int(m.group(3)), MOIS[m.group(2)], int(m.group(1)))
        if d:
            out.append((d, True, m.start(), "jour-mois-annee"))
    for m in re.finditer(r"\b(\d{1,2})[/.](\d{1,2})[/.](\d{2,4})\b", t):
        y = int(m.group(3))
        y = y + 2000 if y < 100 else y
        d = _safe_date(y, int(m.group(2)), int(m.group(1)))
        if d and 2005 <= y <= 2027:
            out.append((d, True, m.start(), "numerique"))
    pris = {p for _, _, p, _ in out}
    for m in re.finditer(rf"\b(\d{{1,2}})(?:er)?\s+({mois_re})\b(?!\s+\d{{4}})", t):
        if m.start() in pris:
            continue
        out.append(((int(m.group(1)), MOIS[m.group(2)]), False, m.start(), "jour-mois"))
    for m in re.finditer(rf"\b({mois_re})\s+(20[0-2]\d)\b", t):
        if any(abs(m.start() - p) < 12 for p in pris):
            continue
        d = _safe_date(int(m.group(2)), MOIS[m.group(1)], 1)
        if d:
            out.append((d, True, m.start(), "mois-annee"))
    for m in re.finditer(r"\b(?:voeux|bonne annee)\s*(20[0-2]\d)\b", t):
        out.append((date(int(m.group(1)), 1, 2), True, m.start(), "voeux"))
    out.sort(key=lambda x: x[2])
    return out


def dates_fichiers(urls):
    """Dates encodées dans les noms de fichiers : VSS-040726.png, 8mars26, 29nov25, 1Mai2026…"""
    out = []
    for u in urls:
        name = norm(Path(urlparse(u).path).stem)
        for m in re.finditer(r"(?<!\d)(\d{2})(\d{2})(\d{2})(?!\d)", name):
            d = _safe_date(2000 + int(m.group(3)), int(m.group(2)), int(m.group(1)))
            if d and 2008 <= d.year <= 2027:
                out.append((d, True, 0, "fichier"))
        abr = "|".join(sorted(MOIS_ABR, key=len, reverse=True))
        for m in re.finditer(rf"(?<!\d)(\d{{1,2}})({abr})[a-z]*-?(\d{{2}}|20\d{{2}})(?!\d)", name):
            y = int(m.group(3))
            y = y + 2000 if y < 100 else y
            d = _safe_date(y, MOIS_ABR[m.group(2)], int(m.group(1)))
            if d and 2008 <= y <= 2027:
                out.append((d, True, 0, "fichier"))
        for m in re.finditer(rf"(?<![a-z])({abr})[a-z]*-?(\d{{2}})(?!\d)", name):
            y = 2000 + int(m.group(2))
            d = _safe_date(y, MOIS_ABR[m.group(1)], 1)
            if d and 2008 <= y <= 2027:
                out.append((d, True, 1, "fichier-mois"))
        # « Planning-Gironde-06-26 » : mois-année
        for m in re.finditer(r"(?<![\d-])(0[1-9]|1[0-2])[-_](1\d|2[0-7])(?![\d-])", name):
            out.append((date(2000 + int(m.group(2)), int(m.group(1)), 1), True, 1, "fichier-mois"))
    return out


def indices_date(txt: str, fichiers: list[str]):
    """Indices de date d'un bloc : (date_sure, type) ; (jour, mois) sans année ; année seule."""
    sure = None
    jm = None
    for d, connue, _, typ in dates_texte(txt[:1500]):
        if connue and sure is None and 2005 <= d.year and d <= DATE_CRAWL + timedelta(days=200):
            sure = (d, "sure", f"date lue dans le texte ({typ})")
        if not connue and jm is None:
            jm = d
    if sure is None:
        for d, *_ in dates_fichiers(fichiers):
            if d <= DATE_CRAWL + timedelta(days=200):
                sure = (d, "deduite", "date tirée du nom d'un fichier")
                break
    m = re.search(r"\b(20[0-2]\d)\b", txt)
    annee = int(m.group(1)) if m and 2005 <= int(m.group(1)) <= DATE_CRAWL.year else None
    return sure, jm, annee


def dater_fil(blocs: list[dict], premiere_page: bool):
    """Attribue une date à chaque bloc d'une page du fil (ordre antéchronologique supposé).
    Les dates sûres servent d'ancres ; les autres sont déduites des ancres voisines."""
    ancres = [(i, b["indices"][0][0]) for i, b in enumerate(blocs) if b["indices"][0]]
    for i, b in enumerate(blocs):
        sure, jm, annee = b["indices"]
        if sure:
            b["date"], b["certitude"], b["explication"] = sure
            continue
        prev = next((d for j, d in reversed(ancres) if j < i), None)
        nxt_idx, nxt = next(((j, d) for j, d in ancres if j > i), (None, None))
        en_tete = prev is None and premiere_page
        if en_tete:
            prev = DATE_CRAWL
        if jm:
            jour, mois = jm
            annees = sorted({y for d in (prev, nxt) if d for y in (d.year, d.year - 1, d.year + 1)},
                            reverse=True) or [DATE_CRAWL.year]
            haut = (prev + timedelta(days=120)) if prev else None
            bas = (nxt - timedelta(days=45)) if nxt else None
            choix = None
            for y in annees:
                c = _safe_date(y, mois, jour)
                if not c or (haut and c > haut) or (bas and c < bas):
                    continue
                ref = prev or nxt
                if choix is None or abs((c - ref).days) < abs((choix - ref).days):
                    choix = c
            if choix:
                b["date"], b["certitude"] = choix, "deduite"
                b["explication"] = "jour et mois lus dans le texte, année déduite des actualités voisines"
                continue
        if annee:
            if prev and prev.year == annee:
                d = prev
            elif nxt and nxt.year == annee:
                d = nxt
            else:
                d = date(annee, 6, 30)
            b["date"], b["certitude"], b["explication"] = d, "estimee", "seule l'année est connue"
            continue
        if en_tete:
            b["en_tete"] = True  # daté plus bas, d'après le premier bloc daté qui suit
            continue
        else:
            d = prev or nxt or DATE_CRAWL
        b["date"], b["certitude"] = d, "estimee"
        b["explication"] = "aucune date : reprise de l'actualité voisine dans le fil"
    # tête de l'accueil sans date : juste avant la première actualité datée, dans l'ordre du fil
    for i in range(len(blocs) - 1, -1, -1):
        b = blocs[i]
        if b.pop("en_tete", False):
            suivant = blocs[i + 1]["date"] if i + 1 < len(blocs) else DATE_CRAWL
            b["date"] = min(DATE_CRAWL, suivant + timedelta(days=1))
            b["certitude"] = "estimee"
            b["explication"] = "en tête de l'accueil sans date : placée juste avant l'actualité suivante"


def choisir_date(txt, fichiers, borne_haute: date | None, annee_ref: int | None):
    """Renvoie (date, certitude, explication). certitude : 'sure' | 'deduite' | 'estimee'."""
    cands = dates_texte(txt[:1500])
    for d, connue, _, typ in cands:
        if connue and (borne_haute is None or d <= borne_haute + timedelta(days=150)) and d.year >= 2005:
            return d, "sure", f"date lue dans le texte ({typ})"
    for d, _, _, typ in dates_fichiers(fichiers):
        if borne_haute is None or d <= borne_haute + timedelta(days=150):
            return d, "deduite", "date tirée du nom d'un fichier"
    for d, connue, _, typ in cands:
        if not connue:
            jour, mois = d
            ref = borne_haute or DATE_CRAWL
            for y in (ref.year, ref.year - 1, ref.year - 2):
                cand = _safe_date(y, mois, jour)
                if cand and cand <= ref + timedelta(days=150):
                    return cand, "deduite", "jour et mois lus dans le texte, année déduite de l'ordre du fil"
    m = re.search(r"\b(20[0-2]\d)\b", txt)
    if m and int(m.group(1)) >= 2005:
        y = int(m.group(1))
        d = date(y, 6, 30) if borne_haute is None or borne_haute.year != y else min(borne_haute, date(y, 12, 31))
        return d, "estimee", "seule l'année est connue"
    return None, "estimee", "aucune date trouvée"


# ---------------------------------------------------------------- nettoyage HTML
def abs_url(u: str) -> str | None:
    if not u:
        return None
    u = u.strip()
    if u.startswith(("mailto:", "tel:", "#", "javascript:")):
        return u if u.startswith(("mailto:", "tel:")) else None
    full = urljoin(BASE, u)
    p = urlparse(full)
    if p.netloc.lower() in ("www.femmes-egalite.org", "femmes-egalite.org", "katstein.wifeo.com"):
        return "http://katstein.wifeo.com" + (p.path or "/") + (("?" + p.query) if p.query else "")
    return full


def interne(u: str) -> str | None:
    """Chemin interne (« images/a/b.jpg », « page.php ») ou None si externe."""
    p = urlparse(u or "")
    if p.netloc == "katstein.wifeo.com":
        return p.path.lstrip("/") or "index.php"
    return None


def est_youtube(src: str) -> bool:
    return bool(re.search(r"(youtube(-nocookie)?\.com|youtu\.be|dailymotion|vimeo)", src or "", re.I))


def youtube_watch(src: str) -> str:
    m = re.search(r"/embed/([A-Za-z0-9_-]{6,})", src)
    if m:
        return f"https://www.youtube.com/watch?v={m.group(1)}"
    return src if src.startswith("http") else "https:" + src


def style_gras_ou_grand(tag: Tag) -> bool:
    if tag.name in ("b", "strong"):
        return True
    st = (tag.get("style") or "").lower()
    if "font-weight: bold" in st or "font-weight:bold" in st or "font-weight: 700" in st:
        return True
    return False


class Nettoyeur:
    """Transforme un fragment HTML Wifeo en HTML simple :
    h2/h3, p (avec strong/em/a/br), ul/ol/li, blockquote, <img> isolées, <figure data-video>."""

    def __init__(self):
        self.images: list[str] = []
        self.documents: list[str] = []
        self.liens: list[str] = []
        self.videos: list[str] = []
        self.ignores: list[str] = []

    def run(self, frag: Tag) -> str:
        for c in frag.find_all(string=lambda s: isinstance(s, Comment)):
            c.extract()
        for t in frag.find_all(["script", "style", "ins", "noscript", "form", "input", "button", "select",
                                "textarea", "object", "embed"]):
            t.decompose()
        for t in frag.select(".wr-menu-topbar, .wr-fdgrs, .wr-close-menu, .perim_pagination"):
            t.decompose()
        blocks: list[str] = []
        self._inline: list[str] = []
        self._walk(frag, blocks)
        self._flush(blocks)
        # fusion des paragraphes vides et doublons de <br>
        out = []
        for b in blocks:
            if b.startswith("<p>"):
                inner = b[3:-4]
                inner = re.sub(r"^(\s|<br>)+|(\s|<br>)+$", "", inner)
                inner = re.sub(r"(<br>\s*){3,}", "<br><br>", inner)
                if not re.sub(r"<[^>]+>|\s", "", inner):
                    continue
                # paragraphes séparés par double <br>
                for part in re.split(r"<br>\s*<br>", inner):
                    part = re.sub(r"^(\s|<br>)+|(\s|<br>)+$", "", part)
                    if re.sub(r"<[^>]+>|\s", "", part):
                        out.append(f"<p>{part}</p>")
            else:
                out.append(b)
        return "\n".join(out)

    # -- accumulateur de texte en ligne
    def _flush(self, blocks):
        html = "".join(self._inline).strip()
        self._inline = []
        if html:
            blocks.append(f"<p>{html}</p>")

    def _esc(self, s: str) -> str:
        return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")

    def _img(self, el: Tag, lien: str | None, blocks):
        src = abs_url(el.get("src") or "")
        if not src:
            return
        if DECORATIF.search(src):
            self.ignores.append(src)
            return
        self._flush(blocks)
        alt = texte_propre(el.get("alt") or "").strip()
        if re.match(r"(résultat de recherche|image associée)", alt, re.I):
            alt = ""
        if src not in self.images:
            self.images.append(src)
        attrs = f' src="{self._esc(src)}" alt="{self._esc(alt)}"'
        w = re.search(r"width:\s*(\d+)px", el.get("style") or "") or (
            re.match(r"^(\d+)$", el.get("width") or "") and re.match(r"(\d+)", el.get("width")))
        if w:
            attrs += f' data-largeur="{w.group(1)}"'
        if lien and lien != src:
            attrs += f' data-lien="{self._esc(lien)}"'
        blocks.append(f"<img{attrs}>")

    def _walk(self, node, blocks, fmt=()):
        for el in list(node.children):
            if isinstance(el, NavigableString):
                txt = texte_propre(str(el))
                if txt:
                    s = self._esc(txt)
                    for f in fmt:
                        s = f"<{f}>{s}</{f}>" if s.strip() else s
                    self._inline.append(s)
                continue
            if not isinstance(el, Tag):
                continue
            name = el.name.lower()
            if name == "br":
                self._inline.append("<br>")
            elif name == "hr":
                self._flush(blocks)
            elif name == "img":
                parent_a = el.find_parent("a")
                lien = abs_url(parent_a.get("href")) if parent_a and parent_a.get("href") else None
                self._img(el, lien, blocks)
            elif name == "iframe":
                src = el.get("src") or ""
                if est_youtube(src):
                    self._flush(blocks)
                    url = youtube_watch(src)
                    self.videos.append(url)
                    blocks.append(f'<figure data-video="{self._esc(url)}"></figure>')
                elif src:
                    self._flush(blocks)
                    u = abs_url(src) or src
                    self.liens.append(u)
                    blocks.append(f'<p><a href="{self._esc(u)}">Voir le contenu intégré</a></p>')
            elif name == "a":
                href = abs_url(el.get("href") or "")
                if el.find("img"):
                    # image cliquable : l'image devient un bloc, le texte éventuel reste un lien
                    self._walk(el, blocks, fmt)
                    if href and not el.get_text(strip=True):
                        i = interne(href)
                        if i and not i.startswith("images/") and href not in self.liens:
                            self.liens.append(href)
                    continue
                inner_before = len(self._inline)
                self._walk(el, blocks, fmt)
                if href:
                    i = interne(href)
                    if i and i.startswith("documents/"):
                        self.documents.append(href)
                    elif i and i.startswith("images/"):
                        if href not in self.images:
                            self.images.append(href)
                    self.liens.append(href)
                    # entoure le texte accumulé depuis le début du lien
                    seg = "".join(self._inline[inner_before:])
                    del self._inline[inner_before:]
                    if re.sub(r"<[^>]+>|\s", "", seg):
                        self._inline.append(f'<a href="{self._esc(href)}">{seg.strip()}</a> ')
                    else:
                        self._inline.append(seg)
            elif name in ("strong", "b") or (name in ("span", "font") and style_gras_ou_grand(el)):
                self._walk(el, blocks, fmt + (("strong",) if "strong" not in fmt else ()))
            elif name in ("em", "i"):
                self._walk(el, blocks, fmt + (("em",) if "em" not in fmt else ()))
            elif name in ("h1", "h2", "h3", "h4", "h5", "h6"):
                self._flush(blocks)
                txt = texte_propre(el.get_text(" ")).strip()
                if el.find("img") or el.find("iframe"):
                    self._walk(el, blocks, fmt)
                    self._flush(blocks)
                if txt:
                    lvl = "h2" if name in ("h1", "h2") else "h3"
                    blocks.append(f"<{lvl}>{self._esc(txt)}</{lvl}>")
            elif name in ("ul", "ol"):
                self._flush(blocks)
                items = []
                for li in el.find_all("li", recursive=False):
                    sub: list[str] = []
                    saved = self._inline
                    self._inline = []
                    self._walk(li, sub, fmt)
                    self._flush(sub)
                    self._inline = saved
                    for s in sub:
                        if s.startswith("<p>"):
                            items.append(f"<li>{s[3:-4]}</li>")
                        else:
                            blocks.append(s)  # image dans une liste : sortie de la liste
                if items:
                    blocks.append(f"<{name}>{''.join(items)}</{name}>")
            elif name == "blockquote":
                self._flush(blocks)
                sub: list[str] = []
                saved = self._inline
                self._inline = []
                self._walk(el, sub, fmt)
                self._flush(sub)
                self._inline = saved
                txt = " ".join(s[3:-4] for s in sub if s.startswith("<p>"))
                if txt:
                    blocks.append(f"<blockquote>{txt}</blockquote>")
                blocks.extend(s for s in sub if not s.startswith("<p>"))
            elif name in BLOCK_TAGS:
                self._flush(blocks)
                self._walk(el, blocks, fmt)
                self._flush(blocks)
            else:  # span, font, u, small, big, sup, sub, center…
                self._walk(el, blocks, fmt)


# ---------------------------------------------------------------- titres
NOMS_PROPRES = ["Femmes Égalité", "Femmes Egalité", "Egalité", "Égalité", "Paris", "France", "Palestine",
                "Gaza", "Israël", "Israel", "Iran", "Liban", "Venezuela", "Nanterre", "Macron", "El Khomri",
                "Humanité", "CGT", "FSU", "LDH", "AFPS", "RN", "DAL", "APL", "Clara Zetkin", "Europe",
                "Sermat", "Lyhanna", "Bastille", "République", "Nation", "Grève Féministe", "Cimade",
                "Front de Gauche", "Carrefour", "Auchan", "Monoprix", "Suresnes", "Gironde", "Afrique",
                "Amérique", "Asie", "Tunisie", "Roanne", "Lyon", "Grenoble", "Bordeaux", "Marseille",
                "Simone Veil", "Combrexelle", "Sécurité sociale", "Premier Mai", "Etat", "État"]
ACCENTS_MAJ = {"EGALITE": "Égalité", "GREVISTES": "grévistes", "GREVE": "grève", "FEMINISTE": "féministe",
               "SOLIDARITE": "solidarité", "SUCCES": "succès", "JOURNEE": "journée", "ELIMINATION": "élimination",
               "PETITION": "pétition", "GENOCIDE": "génocide", "REGULARISATION": "régularisation",
               "AUSTERITE": "austérité", "ETE": "été", "FETE": "fête", "HUMANITE": "Humanité",
               "SECURITE": "sécurité", "EMANCIPATION": "émancipation", "ETAT": "État", "A": "à",
               "APRES-MIDI": "après-midi", "MOBILISEES": "mobilisées", "ANTIFASCITE": "antifasciste",
               "DECEMBRE": "décembre", "FEVRIER": "février", "AOUT": "août", "SALARIE-E-S": "salarié·es",
               "SALARIEES": "salariées", "EGALITE,": "Égalité,"}


def casse_titre(t: str) -> str:
    """Titre en MAJUSCULES → casse normale (avec accents et noms propres usuels)."""
    lettres = [c for c in t if c.isalpha()]
    if not lettres or sum(c.isupper() for c in lettres) / len(lettres) < 0.8:
        return t
    mots = []
    for w in t.split():
        core = w.strip(".,;:!?«»\"'()")
        if core.upper() in ACCENTS_MAJ:
            mots.append(w.replace(core, ACCENTS_MAJ[core.upper()]))
        elif re.fullmatch(r"[A-Z]{2,4}", core) and core in {"CGT", "FSU", "LDH", "AFPS", "RN", "DAL", "APL", "VSS", "IVG", "PPL", "FH", "ONU", "UE", "FO", "CP"}:
            mots.append(w)
        elif re.search(r"\d", core):
            mots.append(w.lower())
        else:
            mots.append(w.lower())
    s = " ".join(mots)
    for np in NOMS_PROPRES:
        s = re.sub(rf"(?i)(?<![\w]){re.escape(np)}(?![\w])", np, s)
    s = s.replace("femmes Égalité", "Femmes Égalité").replace("femmes egalité", "Femmes Égalité")
    return s[:1].upper() + s[1:]


def titre_depuis_html(html: str, images: list[str]) -> tuple[str, bool, str | None]:
    """(titre, douteux, premier_bloc_a_retirer)."""
    soup = BeautifulSoup(html, "lxml")
    for el in soup.body.children if soup.body else []:
        if not isinstance(el, Tag):
            continue
        if el.name == "img" or el.name == "figure":
            continue
        txt = texte_propre(el.get_text(" ")).strip(" :-–")
        if not txt:
            continue
        # première ligne du premier bloc
        lignes = [texte_propre(x).strip(" :-–,") for x in
                  BeautifulSoup(str(el).replace("<br>", "\n").replace("<br/>", "\n"), "lxml").get_text().split("\n")]
        lignes = [re.sub(r"^([B-ZÉ]) (?=[a-zà-ÿ]{2})", r"\1", x) for x in lignes if x]  # lettrines « L es »
        first_line = lignes[0] if lignes else ""
        reste = re.sub(r"\d+|\b(" + "|".join(MOIS) + r")\b", "", norm(first_line))
        date_seule = len(re.sub(r"[^a-z]", "", reste)) <= 4
        # ligne réduite à une date (« 29 septembre », « Le 4 juillet ») : on la complète
        if first_line and date_seule and dates_texte(first_line) and len(lignes) > 1:
            suite = lignes[1]
            if len(suite) > 90:
                suite = suite[:85].rsplit(" ", 1)[0] + "…"
            return casse_titre(f"{first_line} : {suite}"), True, None
        if 4 <= len(first_line) <= 140:
            if first_line == re.sub(r"^([B-ZÉ]) (?=[a-zà-ÿ]{2})", r"\1", txt):
                return casse_titre(first_line), False, str(el)
            return casse_titre(first_line), False, ("LIGNE1", str(el))
        phrase = re.split(r"(?<=[.!?])\s", txt)[0]
        if len(phrase) > 110:
            phrase = phrase[:100].rsplit(" ", 1)[0] + "…"
        return casse_titre(phrase), True, None
    # pas de texte : titre tiré du nom de la première image
    if images:
        stem = Path(urlparse(images[0]).path).stem
        stem = re.sub(r"[-_]+", " ", stem)
        stem = re.sub(r"\b\d+\b", "", stem).strip()
        return f"Affiche : {stem or 'sans titre'}", True, None
    return "Sans titre", True, None


def retirer_titre(html: str, mode) -> str:
    """Enlève du corps le titre repris comme titre de l'article (bloc entier ou 1re ligne)."""
    if not mode:
        return html
    blocs = html.split("\n")
    for k, b in enumerate(blocs):
        if b.startswith(("<img", "<figure")):
            continue
        if not re.sub(r"<[^>]+>|\s", "", b):
            continue
        if isinstance(mode, tuple):  # seulement la première ligne
            m = re.match(r"^<(p|h2|h3)>(.*?)<br>\s*(.*)</\1>$", b, re.S)
            if m:
                blocs[k] = f"<p>{m.group(3).strip()}</p>" if re.sub(r"<[^>]+>|\s", "", m.group(3)) else ""
        else:
            blocs[k] = ""
        break
    return "\n".join(x for x in blocs if x)


# ---------------------------------------------------------------- découpage
def contenu_corps(page: str) -> Tag | None:
    f = SITE / page
    if not f.exists():
        return None
    raw = f.read_bytes()
    try:
        html = raw.decode("utf-8")
    except UnicodeDecodeError:
        html = raw.decode("cp1252", errors="replace")
    soup = BeautifulSoup(html, "lxml")
    corps = soup.select_one(".content_corps")
    return corps


def decouper(corps: Tag, par_titres: bool) -> list[Tag]:
    """Découpe sur les <hr> (ou les titres h1-h4 si demandé) en re-parsant les morceaux."""
    for t in corps.select(".perim_pagination, ins, script, .wr-menu-topbar, .wr-fdgrs, .wr-close-menu"):
        t.decompose()
    html = corps.decode_contents()
    if par_titres:
        morceaux = re.split(r"(?=<h[1-4][\s>])", html, flags=re.I)
    else:
        morceaux = re.split(r"<hr\s*/?>", html, flags=re.I)
    out = []
    for m in morceaux:
        frag = BeautifulSoup(f"<div>{m}</div>", "lxml").div
        out.append(frag)
    return out


CATEGORIES_GENERIQUES = {"Mobilisations"}


def categories_par_mots_cles(texte: str, fichiers: list[str]) -> tuple[list[str], bool]:
    """Catégories classées par nombre d'occurrences de leurs mots-clés (titre compté double).
    Renvoie (catégories, ambigu)."""
    t = norm(texte)
    f = norm(" ".join(Path(urlparse(u).path).stem.replace("-", " ") for u in fichiers))
    scores = []
    for i, (cat, mots) in enumerate(MOTS_CLES):
        s = sum(t.count(m) for m in mots) + 2 * sum(f.count(m) for m in mots)
        if s:
            scores.append((s, -i, cat))
    scores.sort(reverse=True)
    specifiques = [x for x in scores if x[2] not in CATEGORIES_GENERIQUES]
    retenus = specifiques or scores
    cats = [c for _, _, c in retenus[:2]]
    ambigu = len(retenus) >= 3 and retenus[1][0] == retenus[2][0] and retenus[0][0] <= retenus[1][0] + 1
    return cats, ambigu


def hash_court(s: str) -> str:
    return hashlib.sha1(s.encode("utf-8")).hexdigest()[:10]


def extrait_texte(html: str, n=160) -> str:
    t = texte_propre(BeautifulSoup(html, "lxml").get_text(" ")).strip()
    t = re.sub(r"\s+", " ", t)
    return t[:n]


def main():
    sitemap = json.loads((BACKUP / "site-map.json").read_text(encoding="utf-8"))
    menu = sitemap["menu"]
    pages_connues = {p["page"]: p for p in sitemap["pages"] if p.get("status") == 200}

    contenus = []
    categories: dict[str, dict] = {}

    def cat(nom, parent=None, ancienne=None, description=None):
        if nom not in categories:
            categories[nom] = {"nom": nom, "slug": slugify(nom), "parent": parent,
                               "ancienneUrl": ancienne, "description": description}
        return nom

    # --- catégories issues du menu + navigation cible
    navigation = []
    page_info: dict[str, dict] = {}  # page.php → {type, categories, titre}
    for node in menu:
        if node["type"] == "page":
            navigation.append({"libelle": node["titre"], "typeLien": "url", "url": "/", "sousOnglets": []})
            continue
        rub = node["titre"]
        rub_cat = None
        if rub not in RUBRIQUES_SANS_CATEGORIE:
            rub_cat = cat(NOMS_CATEGORIES.get(rub, rub))
        onglet = {"libelle": rub.replace("Egalit", "Égalit"), "sousOnglets": []}
        if rub_cat and rub != "Le journal Egalité":
            onglet.update({"typeLien": "categorie", "categorie": rub_cat})
        else:
            onglet.update({"typeLien": "aucun"})
        for sub in node.get("enfants", []):
            p = sub.get("page")
            if not p:
                continue
            label = sub["titre"]
            if p in PAGES_FIXES:
                page_info[p] = {"type": "page", "categories": [], "titreMenu": label}
                onglet["sousOnglets"].append({"libelle": label, "typeLien": "page", "page": p})
            elif rub in RUBRIQUES_THEMATIQUES and p not in SOUS_PAGES_NON_THEMATIQUES:
                sc = cat(NOMS_CATEGORIES.get(label, label), parent=rub_cat, ancienne=None)
                page_info[p] = {"type": "article", "categories": [sc], "titreMenu": label}
                onglet["sousOnglets"].append({"libelle": label, "typeLien": "categorie", "categorie": sc})
            else:
                page_info[p] = {"type": "article", "categories": [rub_cat] if rub_cat else [], "titreMenu": label}
                onglet["sousOnglets"].append({"libelle": label, "typeLien": "article", "article": p})
        navigation.append(onglet)
    cat(CATEGORIE_DEFAUT, description="Actualités récentes de l'organisation.")
    # sous-catégories géographiques supplémentaires utilisées par les mots-clés
    for nom in ("Palestine", "Afrique", "Amérique Latine", "Asie"):
        if nom in categories and not categories[nom]["parent"]:
            categories[nom]["parent"] = "Femmes du monde"
    for nom, _ in MOTS_CLES:
        if nom not in categories:
            cat(nom, parent="Mobilisations" if nom not in ("Femmes du monde",) else None)

    # pages découvertes hors menu (ex. elkhomri2.php)
    for p in pages_connues:
        if p in FEED_PAGES or p in page_info:
            continue
        page_info[p] = {"type": "article", "categories": [], "titreMenu": None, "horsMenu": True}
    if "elkhomri2.php" in page_info:
        page_info["elkhomri2.php"]["categories"] = ["Loi El Khomri"]

    # --- pages de rubrique
    for p, info in page_info.items():
        corps = contenu_corps(p)
        if corps is None:
            continue
        for t in corps.select(".perim_pagination, ins, script"):
            t.decompose()
        n = Nettoyeur()
        html = n.run(corps)
        titre = TITRES.get(p) or (info.get("titreMenu") or "").replace("Egalit", "Égalit") \
            or casse_titre(pages_connues[p].get("titre", p))
        texte = BeautifulSoup(html, "lxml").get_text(" ")
        raisons = []
        item = {
            "id": p.replace(".php", ""),
            "type": info["type"],
            "titre": titre,
            "slug": slugify(titre) if info["type"] == "page" else slugify(p.replace(".php", "")),
            "ancienneUrl": p,
            "source": {"page": p, "bloc": None},
            "html": html,
            "images": n.images,
            "documents": sorted(set(n.documents)),
            "videos": n.videos,
            "liens": sorted(set(n.liens)),
            "ignores": n.ignores,
        }
        if info["type"] == "article":
            # date de publication = date la plus récente mentionnée (contenus de type « dossier »)
            ds = [d for d, connue, _, _ in dates_texte(texte) if connue and 2005 <= d.year <= DATE_CRAWL.year]
            ds += [d for d, *_ in dates_fichiers(n.images + n.documents) if d <= DATE_CRAWL]
            m = re.search(r"(20[0-2]\d)", p + " " + titre)
            if ds:
                d = max(ds)
                if m and abs(d.year - int(m.group(1))) > 1:
                    d = date(int(m.group(1)), 6, 30)
                    raisons.append("date estimée d'après l'année du titre")
            elif m:
                d = date(int(m.group(1)), 3, 8) if "8 mars" in titre else date(int(m.group(1)), 6, 30)
                raisons.append("date estimée d'après l'année du titre")
            else:
                d = date(2015, 1, 1)
                raisons.append("aucune date trouvée : date arbitraire (1er janvier 2015)")
            item["date"] = d.isoformat()
            item["categories"] = [c for c in info["categories"] if c]
            if not item["categories"]:
                guess, _ = categories_par_mots_cles(texte, n.images)
                item["categories"] = guess[:2] or [CATEGORIE_DEFAUT]
                raisons.append("catégorie devinée (page hors menu)")
            nb_hr = len(corps.find_all("hr"))
            if nb_hr >= 4:
                item["note"] = f"Ancienne page « dossier » regroupant {nb_hr + 1} blocs, conservée en un seul article."
        if not re.sub(r"\s", "", texte) and not n.images and not n.videos:
            raisons.append("page vide sur l'ancien site")
        if info.get("horsMenu"):
            raisons.append("page absente du menu (trouvée par un lien)")
        item["aVerifier"] = bool(raisons) and info["type"] == "article"
        item["raisons"] = raisons
        contenus.append(item)

    # --- fil d'actualités de l'accueil
    ordre = 0
    for page in FEED_PAGES:
        corps = contenu_corps(page)
        if corps is None:
            continue
        par_titres = len(corps.find_all("hr")) == 0
        morceaux = decouper(corps, par_titres)
        blocs = []
        for i, frag in enumerate(morceaux):
            n = Nettoyeur()
            html = n.run(frag)
            texte = texte_propre(BeautifulSoup(html, "lxml").get_text(" ")).strip()
            if not texte and not n.images and not n.videos:
                continue
            # en-tête du site (« Nous contacter », Facebook, rencontres) : pas une actualité
            if page == "index.php" and i == 0 and len(texte) < 120 and "contacter" in texte.lower():
                continue
            blocs.append({"i": i, "n": n, "html": html, "texte": texte,
                          "indices": indices_date(texte, n.images + n.documents)})
        dater_fil(blocs, premiere_page=(page == "index.php"))
        for b in blocs:
            i, n, html, texte = b["i"], b["n"], b["html"], b["texte"]
            raisons = []
            titre, titre_douteux, a_retirer = titre_depuis_html(html, n.images)
            if titre_douteux:
                raisons.append("titre déduit automatiquement")
            corps_html = retirer_titre(html, a_retirer)
            d, certitude, explication = b["date"], b["certitude"], b["explication"]
            if certitude != "sure":
                raisons.append(f"date incertaine ({explication})")
            cats, ambigu = categories_par_mots_cles(texte, n.images + n.documents)
            if not cats:
                cats = [CATEGORIE_DEFAUT]
                raisons.append("catégorie non trouvée : « Actualités » par défaut")
            elif ambigu:
                raisons.append("catégorie incertaine (plusieurs thèmes à égalité)")
            if par_titres:
                raisons.append("découpage hésitant (page sans séparateurs, découpée sur les titres)")
            if len(texte) > 6000:
                raisons.append("bloc très long : il regroupe peut-être plusieurs actualités")
            if not texte and len(n.images) > 0:
                pass  # simple affiche : titre déjà marqué douteux
            ordre += 1
            ancienne = f"{page}#{hash_court(html)}"
            contenus.append({
                "id": f"{page.replace('.php', '')}-{i:02d}",
                "type": "article",
                "titre": titre,
                "slug": slugify(f"{titre}")[:70].rstrip("-") or f"actualite-{ordre}",
                "ancienneUrl": ancienne,
                "source": {"page": page, "bloc": i, "ordreFil": ordre},
                "date": d.isoformat(),
                "categories": cats,
                "html": corps_html,
                "images": n.images,
                "documents": sorted(set(n.documents)),
                "videos": n.videos,
                "liens": sorted(set(n.liens)),
                "ignores": n.ignores,
                "aVerifier": bool(raisons),
                "raisons": raisons,
            })

    # slugs uniques
    vus: dict[str, int] = {}
    for c in contenus:
        base = c["slug"] or c["id"]
        if base in vus:
            vus[base] += 1
            c["slug"] = f"{base}-{vus[base]}"
        else:
            vus[base] = 1

    # catégories utilisées seulement
    utilisees = {x for c in contenus for x in c.get("categories", [])}
    utilisees |= {o.get("categorie") for o in navigation if o.get("categorie")}
    utilisees |= {s.get("categorie") for o in navigation for s in o["sousOnglets"] if s.get("categorie")}
    for nom in list(utilisees):
        par = categories.get(nom, {}).get("parent")
        while par:
            utilisees.add(par)
            par = categories.get(par, {}).get("parent")
    cats_out = [c for c in categories.values() if c["nom"] in utilisees]

    # accueil par défaut
    numero = None
    for c in contenus:
        if c["source"]["page"] == "index.php" and re.search(r"n°\s*\d+", c["titre"] + c["html"], re.I) and "egalit" in norm(c["titre"]):
            numero = c
            break
    accueil = {
        "bandeau": {
            "titre": "Le journal Égalité" + (f" — {re.search(r'n°\s*\d+', numero['titre'] + numero['html'], re.I).group(0)} vient de paraître" if numero else ""),
            "texte": "Retrouvez notre revue auprès de nos militantes, dans nos rencontres et dans les mobilisations. Abonnez-vous à la version papier ou numérique !",
            "image": next((u for u in (numero or {}).get("images", []) if "UNE" in u or "une" in u), (numero or {}).get("images", [None])[0] if numero else None),
            "bouton": {"libelle": "S'abonner", "typeLien": "page", "page": "sabonner.php"},
        },
        "derniersArticles": {"titre": "Dernières actualités", "nombre": 10},
    }

    data = {
        "genere_le": date.today().isoformat(),
        "source": BASE,
        "categories": cats_out,
        "navigation": navigation,
        "accueil": accueil,
        "contenus": contenus,
    }
    OUT.mkdir(exist_ok=True)
    (OUT / "contenus.json").write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")

    with open(OUT / "rapport.csv", "w", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f, delimiter=";")
        w.writerow(["id", "type", "titre", "date", "categorie", "url_origine", "nb_images", "aVerifier", "raisons", "extrait"])
        for c in contenus:
            src = c["source"]["page"]
            w.writerow([c["id"], c["type"], c["titre"], c.get("date", ""), " | ".join(c.get("categories", [])),
                        BASE + src + (f" (bloc {c['source']['bloc']})" if c["source"]["bloc"] is not None else ""),
                        len(c["images"]), "oui" if c["aVerifier"] else "non", " ; ".join(c["raisons"]),
                        extrait_texte(c["html"])])

    nb_art = sum(1 for c in contenus if c["type"] == "article")
    nb_pg = sum(1 for c in contenus if c["type"] == "page")
    nb_av = sum(1 for c in contenus if c["aVerifier"])
    print(f"{len(contenus)} contenus : {nb_art} articles, {nb_pg} pages fixes ; "
          f"{nb_av} à vérifier ; {len(cats_out)} catégories")


if __name__ == "__main__":
    main()
