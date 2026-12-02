# Site de l'Organisation de Femmes Égalité

Nouveau site de l'association, qui remplace l'ancien site Wifeo (`katstein.wifeo.com`, affiché sous `femmes-egalite.org`).

- **Site public** : Next.js, design responsive et accessible.
- **Administration** : Payload CMS, en français. Articles, pages, catégories, images/PDF, menu et page d'accueil se gèrent sans code.
- **Base de données** : PostgreSQL.
- Tout tourne dans **Docker** : deux conteneurs, `app` et `db`.

Le guide pour la personne qui gère le contenu est dans **[GUIDE-EDITRICE.md](GUIDE-EDITRICE.md)**.
Les choix faits pendant la migration sont dans **[DECISIONS.md](DECISIONS.md)**.

---

> ## ⚠️ À NE JAMAIS FAIRE
>
> ```
> docker compose down -v
> ```
>
> L'option **`-v` supprime définitivement la base de données ET toutes les images/PDF** (volumes `db_data` et `media`).
> Pour arrêter le site, utilisez simplement `docker compose stop` ou `docker compose down` (sans `-v`).

---

## 1. Lancer le site en local

Prérequis : Docker Engine et le plugin Compose (sous Windows/WSL : `bash scripts/install-docker-wsl.sh`).

```bash
cp .env.example .env        # puis éditez .env : mots de passe, PAYLOAD_SECRET (openssl rand -hex 32)
docker compose up -d --build
```

- Site : <http://localhost:3000>
- Administration : <http://localhost:3000/admin>

Au premier démarrage, l'application :
1. crée les tables (migrations appliquées automatiquement) ;
2. crée le compte **administratrice** défini dans `.env` (`ADMIN_EMAIL` / `ADMIN_PASSWORD`), et le compte **éditrice** de test si `EDITRICE_EMAIL` / `EDITRICE_PASSWORD` sont remplis.

Voir l'état et les journaux :

```bash
docker compose ps
docker compose logs -f app
```

## 2. Importer le contenu de l'ancien site

Le contenu de Wifeo est déjà sauvegardé dans `backup/` et préparé dans `migration/contenus.json`. Pour le charger dans le site (Node.js requis sur la machine) :

```bash
npm ci
npm run import
```

L'import passe par l'API du site, comme une saisie normale. Il est **relançable sans créer de doublons** : il ne crée que ce qui manque. Rapport détaillé : `migration/rapport-import.json`.

`npm run import -- --mettre-a-jour` réécrit aussi les contenus déjà importés. ⚠️ Cela écrase les corrections faites dans l'admin.

<details>
<summary>Refaire la sauvegarde ou l'extraction depuis Wifeo (facultatif)</summary>

```bash
python3 -m venv .venv && .venv/bin/pip install requests beautifulsoup4 lxml
.venv/bin/python scripts/backup/crawl.py --check-external      # étape 1 : sauvegarde (lecture seule, 1 req/s)
.venv/bin/python scripts/backup/crawl.py --reprendre           # retente seulement les fichiers manquants
.venv/bin/python scripts/migration/extract.py                  # étape 2 : migration/contenus.json + rapport.csv
```
</details>

## 3. Créer un compte

**Depuis l'administration** (recommandé) : connectez-vous en administratrice, puis menu **Réglages → Utilisatrices → Créer**. Choisissez le rôle :

| Rôle | Peut faire |
|---|---|
| **Administratrice** | Tout, y compris gérer les comptes et les paramètres du site (nom, logo, réseaux sociaux, coordonnées) |
| **Éditrice** | Écrire, modifier et publier les articles et pages, gérer les catégories, images et PDF, le menu et la page d'accueil. Ne voit pas la gestion des comptes ni les paramètres |

**Depuis le `.env`** : remplissez `ADMIN_EMAIL` / `ADMIN_PASSWORD`, puis lancez `docker compose restart app` (ou `npm run seed` hors Docker). Le compte est créé s'il n'existe pas encore ; un compte existant n'est jamais modifié.

Mot de passe oublié : un compte administratrice peut le changer dans la fiche de l'utilisatrice.

## 4. Sauvegarder et restaurer

À faire **régulièrement** (par exemple chaque semaine) et **avant chaque mise à jour** :

```bash
bash scripts/sauvegarde.sh
```

Cela crée `sauvegardes/AAAA-MM-JJ_HHMM/` avec :
- `base.dump` : la base PostgreSQL (`pg_dump`) ;
- `media.tar.gz` : toutes les images et tous les PDF (archive du volume `media`).

Copiez ce dossier hors de la machine (disque externe, cloud…).

Pour restaurer (remplace tout le contenu actuel) :

```bash
bash scripts/restauration.sh sauvegardes/2026-12-02_1530
```

## 5. Mettre à jour le site

```bash
bash scripts/sauvegarde.sh        # toujours sauvegarder d'abord
git pull                          # récupérer la nouvelle version du code
docker compose up -d --build      # reconstruire et redémarrer (les migrations s'appliquent seules)
docker compose logs -f app        # vérifier que tout démarre bien
```

Les volumes `db_data` et `media` sont conservés entre les mises à jour. Encore une fois : **jamais `down -v`**.

## 6. Démo en ligne (GitHub Pages)

En attendant un vrai hébergement, une **copie statique** du site est publiée sur <https://jxouille.github.io/FemmeEgalite/> :

- le site public, identique à la vraie application (recherche et menu mobile refaits en petit JavaScript) ;
- une **copie navigable de l'administration** (compte éditrice) sous `/admin-demo/connexion/` : on clique d'écran en écran, mais rien n'est enregistré ;
- ni le guide ni la documentation ne sont publiés.

Pour la régénérer et la republier (le site doit tourner : `docker compose up -d`) :

```bash
npx playwright install --with-deps chromium   # une seule fois
bash scripts/static/export.sh --publier       # génère build/static puis publie la branche gh-pages
```

## 7. Développement

```bash
docker compose up -d db                  # seulement la base
npm ci
npm run migrate                          # appliquer les migrations
npm run dev                              # http://localhost:3000 (rechargement à chaud)
```

Après une modification du schéma (collections, champs) :

```bash
npm run payload migrate:create nom-du-changement
npm run generate:types
npm run generate:importmap   # si des composants d'admin ont été ajoutés
```

Contrôles :

```bash
npm run typecheck
node --env-file=.env scripts/tests/droits.mjs http://localhost:3000   # droits éditrice / admin
```

### Organisation du code

```
src/
  collections/   Articles, Pages, Categories, Media, Users
  globals/       Navigation (menu), Accueil (blocs), Parametres
  fields/        champs réutilisables (éditeur riche, liens, slug…)
  access/        rôles et droits
  app/(frontend) site public (accueil, articles, catégories, recherche, 404, sitemap, redirections)
  app/(payload)  administration (générée par Payload)
  migrations/    évolutions du schéma de la base
scripts/
  backup/        étape 1 — sauvegarde de Wifeo
  migration/     étape 2 — extraction / découpage
  import/        étape 5 — import via l'API
  tests/         test des droits
backup/          copie brute de l'ancien site + site-map.json + rapports
migration/       contenus.json, rapport.csv (contenus extraits)
```

### Variables d'environnement (`.env`)

| Variable | Rôle |
|---|---|
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` | identifiants de la base |
| `DATABASE_URL` | connexion à la base hors Docker (dans Docker, elle est recalculée) |
| `PAYLOAD_SECRET` | clé secrète (longue chaîne aléatoire) |
| `NEXT_PUBLIC_SERVER_URL` | adresse publique du site, sans `/` final |
| `APP_PORT` | port local (3000 par défaut) |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | compte administratrice créé au démarrage |
| `EDITRICE_EMAIL`, `EDITRICE_PASSWORD` | compte éditrice de test (facultatif) |

Le fichier `.env` contient des secrets : **il ne doit jamais être commité**. Il est exclu par `.gitignore`.
