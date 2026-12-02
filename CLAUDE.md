# CLAUDE.md — reprise du projet Femmes Égalité

Contexte pour une nouvelle session Claude Code. Lire aussi `DECISIONS.md` (tous les choix faits), `README.md` (exploitation) et `GUIDE-EDITRICE.md` (guide non technique).

## Le projet

Refonte du site de l'association « Organisation de Femmes Égalité », la tante de l'utilisateur. L'ancien site est sur Wifeo (`http://katstein.wifeo.com`, affiché via un cadre sous `femmes-egalite.org`). Il est vieillot, payant et risque de fermer.

Objectif : un site moderne que la tante (non développeuse) gère seule : articles, catégories, menu, accueil.

L'utilisateur s'exprime en **français**. Toute l'interface, la documentation et les messages de commit sont en français.

## Environnement

- WSL2 Ubuntu 26.04, projet dans `~/project/FemmeEgalite`. VS Code est ouvert depuis Windows sur `\\wsl.localhost\Ubuntu\...`.
- **Docker Engine natif dans WSL** (installé par `scripts/install-docker-wsl.sh`). **Ne pas utiliser Docker Desktop** : demande explicite de l'utilisateur.
- Depuis l'outil PowerShell de Windows, le passage des guillemets vers `wsl -- bash -c '...'` est cassé. Écrire un script `.sh` puis lancer `wsl -d Ubuntu -- bash -l /mnt/c/.../script.sh`.
- Node 24 et Python 3.14 dans WSL. Venv Python : `.venv/` (requests, beautifulsoup4, lxml).
- Push GitHub : remote `https://github.com/Jxouille/FemmeEgalite.git`. WSL utilise le gestionnaire d'identifiants de Git pour Windows (`credential.helper` configuré localement dans ce dépôt). `gh` n'est pas installé.

## Stack

- Next.js 16 (App Router) + **Payload CMS 3.94** (TypeScript), une seule application.
- PostgreSQL 17 (`@payloadcms/db-postgres`). Le code reste compatible SQLite (voir DECISIONS.md).
- `docker-compose.yml` : services `app` et `db`, volumes `db_data` et `media`, secrets dans `.env` (non commité ; modèle `.env.example`).
- **Jamais `docker compose down -v`** : cela supprime la base et les médias.

## Commandes utiles

```bash
docker compose up -d --build          # site complet (http://localhost:3000, admin /admin)
docker compose up -d db && npm run dev # développement (après npm run migrate)
npm run import                        # import Wifeo → Payload via REST (idempotent, clé ancienneUrl)
npm run typecheck
node --env-file=.env scripts/tests/droits.mjs http://localhost:3000   # 17 tests de droits/accueil
.venv/bin/python scripts/backup/crawl.py --check-external --reprendre # retenter les médias manquants
.venv/bin/python scripts/migration/extract.py                         # régénère migration/contenus.json
bash scripts/static/export.sh         # version statique de démo (GitHub Pages)
```

Après un changement de schéma : `npm run payload migrate:create <nom>`, `npm run generate:types` et, si un composant d'admin a été ajouté, `npm run generate:importmap`. En production, les migrations sont appliquées au démarrage (`prodMigrations`) ; `push: false` partout.

Comptes de test : ceux définis dans le `.env` local (`ADMIN_EMAIL` / `ADMIN_PASSWORD`, `EDITRICE_EMAIL` / `EDITRICE_PASSWORD`). Le dépôt est **public** : ne jamais y écrire de mot de passe.

## Architecture

- `src/collections/` : Articles (brouillons, aperçu en direct, `aVerifier`, `epingle`, `ancienneUrl`), Pages, Categories (parent), Media (images + PDF/doc, tailles vignette/moyenne/grande), Users (rôles `admin` / `editrice`).
- `src/globals/` : Navigation (onglets et sous-onglets en tableaux glissables), Accueil (blocs bandeau, articlesUne, derniersArticles, categorie, texteLibre, galerie), Parametres (réservé à l'admin).
- `src/access/roles.ts` : l'éditrice gère contenus, médias, menu et accueil, mais pas les Users ni les Parametres (masqués dans son admin).
- `src/components/admin/` : Bienvenue (tuiles du tableau de bord), NavRowLabel, GuideView et GuideNavLink. L'onglet « Guide » (`/admin/guide`) n'est visible qu'après connexion ; l'éditrice ne voit que GUIDE-EDITRICE.md, l'admin voit aussi README et DECISIONS. Les .md sont copiés dans l'image Docker (`/app/docs`).
- `src/app/(frontend)/` : site public. Toutes les pages sont rendues dynamiquement (`force-dynamic`). Routes `/articles/[slug]`, `/categorie/[slug]`, `/[slug]` (pages fixes), `/recherche`, `/apercu` (mode brouillon), `/ancienne-adresse/[...]` (redirections 301 des `.php`, `/images/...` et `/documents/...` via les rewrites de `next.config.ts`), sitemap.
- `scripts/backup/crawl.py` (étape 1), `scripts/migration/extract.py` (étape 2), `scripts/import/` (étape 5, REST, HTML nettoyé → Lexical dans `lexical.ts`), `scripts/static/` (export GitHub Pages).

## État au 2 décembre 2026

- Les étapes 1 à 6 de la consigne d'origine sont faites et commitées. L'onglet Guide de l'admin, ce fichier et la démo GitHub Pages ont été ajoutés ensuite.
- Contenu importé : 22 catégories, 116 articles (89 « À vérifier »), 12 pages fixes, menu à 9 onglets, accueil par défaut.
- **Problème connu : médias Wifeo.** Seuls environ 88 fichiers sur 407 ont été sauvegardés. Le serveur Wifeo répond 404 ou 503 de façon instable : une partie des fichiers est vraiment supprimée, une autre est temporairement refusée. Pour réessayer plus tard : `crawl.py --reprendre` puis `npm run import`. L'import complète automatiquement les contenus restés intacts, sans écraser les retouches faites dans l'admin (suivi dans `migration/etat-import.json`, non commité). Ne jamais changer le user-agent ni contourner un refus du serveur.
- **En attente** : les retours de la tante après sa découverte du site, puis le choix d'un vrai hébergement et du nom de domaine. L'utilisateur s'en occupe ; ne pas déployer sans sa demande.

## Règles de travail convenues

- Ne jamais modifier le site Wifeo : lecture seule, crawl poli (1 req/s minimum entre requêtes).
- Ambiguïté de classement ou de structure : choisir le plus raisonnable et le noter dans `DECISIONS.md`.
- Un commit par étape ou fonctionnalité, messages en français.
- Tester : le site démarre, l'admin fonctionne, l'éditrice ne voit pas la gestion des comptes, l'accueil se réorganise, l'import se relance sans doublon (`scripts/tests/droits.mjs` couvre l'essentiel).
- Ne pas mettre le guide ni la documentation sur le site public : uniquement dans l'admin, après connexion.
