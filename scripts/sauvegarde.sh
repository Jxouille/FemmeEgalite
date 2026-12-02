#!/usr/bin/env bash
# Sauvegarde complète : base PostgreSQL (pg_dump) + archive des fichiers envoyés (volume « media »).
# Usage : bash scripts/sauvegarde.sh            → crée sauvegardes/AAAA-MM-JJ_HHMM/
set -euo pipefail
cd "$(dirname "$0")/.."
set -a; . ./.env; set +a

DEST="sauvegardes/$(date +%Y-%m-%d_%H%M)"
mkdir -p "$DEST"

echo "→ Base de données…"
docker compose exec -T db pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --format=custom --no-owner \
  > "$DEST/base.dump"

echo "→ Images et documents (volume media)…"
docker run --rm -v femmes-egalite_media:/media:ro -v "$PWD/$DEST":/out alpine \
  tar czf /out/media.tar.gz -C /media .

ls -lh "$DEST"
echo "Sauvegarde terminée : $DEST"
echo "Pensez à copier ce dossier ailleurs (disque externe, cloud…)."
