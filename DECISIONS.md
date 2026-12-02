# Décisions prises pendant la refonte

Ce fichier liste les choix faits quand la consigne laissait une ambiguïté. Chaque choix peut être revu.

## Sauvegarde (étape 1)

- **Crawl en lecture seule** : uniquement des requêtes `GET` (et `HEAD` pour tester les liens externes), 1 requête par seconde, user-agent explicite `FemmesEgaliteBackupBot/1.0`. Les liens vers `femmes-egalite.org` sont ramenés vers `katstein.wifeo.com` : c'est le même site, affiché dans un cadre.
- **Serveur Wifeo saturé (HTTP 503)** : le premier passage a reçu beaucoup de 503 sur les images. Le script fait de nouvelles tentatives en respectant `Retry-After`, puis un second passage plus lent (`--reprendre`, 3 s entre requêtes) qui ne retélécharge que les fichiers manquants. L'identité du robot n'est jamais changée pour contourner un refus.
- **Encodage** : les pages actuelles sont servies en UTF-8. Le script décode selon le `charset` déclaré, puis UTF-8 strict, puis Windows-1252. Les octets bruts sont toujours enregistrés tels quels.
- **Liens morts** : listés dans `backup/rapport-crawl.md`. Les 404 internes sont surtout des images supprimées de Wifeo depuis longtemps mais encore citées dans de vieilles pages.

## Extraction et classement (étape 2)

### Règle Page fixe / Article

| Contenu | Devient | Pourquoi |
|---|---|---|
| Rubriques « L'Organisation… » (Plateforme, Coordination), « Le journal Égalité » (Présentation, S'abonner, Anciens numéros, Autres publications), « Contacts » (Contact, Permanences, Comités) | **Page fixe** | Informations permanentes, pas des actualités datées |
| Textes de référence intemporels : Histoire du 8 mars, Clara Zetkin (bio et citations) | **Page fixe** | Ils ne « vieillissent » pas et ne doivent pas descendre dans un fil |
| Toutes les autres sous-pages du menu (communiqués 2017/2018, mobilisations, 8 mars 2012–2018, Fête de l'Huma, Femmes du monde…) | **Article** | Contenus liés à une date ou à une campagne |
| Les 4 pages du fil d'accueil (`index.php`, `page-2/3/4.php`) | **Un article par bloc** | Demandé |
| Page trouvée hors menu (`elkhomri2.php`) | Article « à vérifier » | Rattachée à la catégorie « Loi El Khomri » |

### Catégories

- Chaque **rubrique du menu** contenant des articles devient une catégorie : Positions et communiqués, Mobilisations, Fête de l'Humanité, 8 mars, Femmes du monde, Journal Égalité.
- Dans les rubriques **thématiques** (Mobilisations, Femmes du monde), chaque sous-page devient aussi une **sous-catégorie** (Palestine, Violences faites aux femmes, Travailleuses sans-papiers…). Les nouveaux articles pourront y être rangés. Le menu pointe vers la sous-catégorie, qui contient l'ancienne page importée comme article.
- Exception : « Archives » reste un simple article de « Mobilisations ».
- Une catégorie « **Actualités** » reçoit les actualités dont le thème n'a pas été reconnu. Ces articles sont marqués « À vérifier ».
- Les actualités de l'accueil reçoivent **1 ou 2 catégories proposées** par mots-clés (score par nombre d'occurrences, voir `MOTS_CLES` dans `scripts/migration/extract.py`). « Mobilisations » ne sert que de repli quand aucun thème plus précis n'est trouvé.

### Découpage du fil d'accueil

- Découpage sur les traits horizontaux (`<hr>`) de Wifeo. `page-4.php` n'en a pas : elle est découpée sur ses titres, et tous ses articles portent « découpage hésitant ».
- Le premier bloc de l'accueil (« Nous contacter », icône Facebook, lien « Rencontres ») est l'en-tête du site, pas une actualité : il est ignoré.
- Les longues pages « dossier » du menu (ex. salaires des métiers féminisés, 28 blocs) sont gardées **en un seul article** pour respecter la règle « une page = un article ». Une note l'indique dans l'admin.

### Dates

Ordre de priorité :
1. Date complète lue dans le texte (« 8 mars 2026 », « 18 décembre 2025 », « Vœux 2026 »).
2. Date codée dans un nom de fichier (`VSS-040726.png` → 4/7/2026, `29nov25`, `8mars26`, `Planning-Gironde-06-26`).
3. Jour et mois sans année (« 29 septembre ») : l'année est déduite des actualités voisines **de la même page** du fil. Les pages Wifeo ne sont pas strictement chronologiques entre elles : `page-4` (janvier 2016) est plus récente que `page-3` (2013–2015).
4. Sinon, date de l'actualité voisine.

Tout ce qui n'est pas une date complète lue dans le texte est marqué « À vérifier », avec l'explication dans le champ « Pourquoi à vérifier ? ». L'heure de publication est réglée pour que l'ordre d'origine du fil soit conservé entre articles du même jour.

### Titres

- Le titre est la première ligne du bloc si elle fait moins de 140 caractères. Elle est alors retirée du corps pour éviter le doublon.
- Une ligne réduite à une date (« 29 septembre ») est complétée par la ligne suivante.
- Les titres en MAJUSCULES sont remis en casse normale (accents et noms propres usuels rétablis). Ces cas sont imparfaits mais faciles à corriger.
- Un bloc sans texte (affiche seule) est titré « Affiche : <nom du fichier> » et marqué « À vérifier ».

### Nettoyage

Polices, couleurs, tailles, tableaux de mise en page et `&nbsp;` en rafale sont supprimés. Restent : titres, paragraphes, gras/italique, listes, liens, images (en blocs séparés), vidéos YouTube (bloc « Vidéo »). Les petites images décoratives externes (icône Facebook, flèches GIF, vignettes Google) sont retirées.

## Application (étapes 3–4)

- **Paramètres du site** (nom, logo, réseaux, coordonnées) : réservés à l'administratrice. La consigne dit que l'éditrice ne gère pas « la config ». Elle garde la main sur le menu, l'accueil et tous les contenus.
- **Prévisualisation** (demande ajoutée en cours de route) : articles, pages et accueil ont des brouillons, un bouton « Aperçu » et un **aperçu en direct** à côté de l'éditeur (téléphone/tablette/ordinateur). Le mode aperçu n'est accessible qu'aux personnes connectées.
- **Recherche** : un champ caché `texteRecherche` (texte brut du contenu, recalculé à l'enregistrement) permet une recherche simple qui fonctionne aussi bien sous PostgreSQL que sous SQLite.
- **Compatibilité SQLite** : aucun code ne dépend de PostgreSQL. Pour basculer : `npm i @payloadcms/db-sqlite`, remplacer `postgresAdapter(...)` par `sqliteAdapter({ client: { url: process.env.DATABASE_URL } })` dans `src/payload.config.ts`, puis régénérer les migrations (`npm run payload migrate:create`).
- **Migrations** : le schéma n'évolue que par les migrations (`push: false`). En production, elles sont appliquées automatiquement au démarrage (`prodMigrations`).
- **Pages publiques rendues à chaque visite** (`force-dynamic`) : les modifications sont visibles immédiatement, sans cache à vider. C'est largement suffisant pour l'audience du site.
- **URLs** : pages fixes `/<slug>`, articles `/articles/<slug>`, catégories `/categorie/<slug>`.
- **Redirections 301** : toute adresse `*.php` est cherchée dans `ancienneUrl` (pages, articles, catégories), sinon elle mène à une recherche. `index.php` et `page-N.php` mènent à l'accueil. Les anciens liens directs `/images/...` et `/documents/...` mènent au fichier importé.
- **Docker** : Docker Engine est installé directement dans Ubuntu (WSL), sans Docker Desktop, à la demande de l'utilisateur (`scripts/install-docker-wsl.sh`).

## Import (étape 5)

- Passe par l'**API REST** de l'application lancée (comme une saisie dans l'admin). Les fichiers arrivent donc dans le volume `media` du conteneur.
- **Idempotent** : clé `ancienneUrl` pour les articles, pages et médias (chemin `images/...` d'origine), `slug` pour les catégories. Une relance ne crée que ce qui manque. `--mettre-a-jour` réécrit tout et **écrase les corrections faites dans l'admin**.
- Les articles issus de l'accueil n'ont pas d'URL propre sur l'ancien site. Leur `ancienneUrl` vaut `index.php#<empreinte du contenu>`, ce qui reste stable tant que la sauvegarde ne change pas.
- Tous les contenus importés sont **publiés** (ils l'étaient déjà sur l'ancien site), y compris ceux « À vérifier ».
- Le menu, l'accueil et les paramètres ne sont initialisés que s'ils sont vides, pour ne jamais écraser l'organisation choisie par l'éditrice.
