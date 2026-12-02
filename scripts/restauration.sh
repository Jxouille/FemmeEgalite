#!/usr/bin/env bash
# Restaure une sauvegarde faite par scripts/sauvegarde.sh.
# Usage : bash scripts/restauration.sh sauvegardes/2026-12-02_1530
# ⚠️  Remplace TOUT le contenu actuel du site par celui de la sauvegarde.
set -euo pipefail
cd "$(dirname "$0")/.."
SRC="${1:?Indiquez le dossier de sauvegarde, ex. sauvegardes/2026-12-02_1530}"
[ -f "$SRC/base.dump" ] && [ -f "$SRC/media.tar.gz" ] || { echo "Dossier de sauvegarde invalide : $SRC"; exit 1; }
set -a; . ./.env; set +a

read -r -p "Le contenu actuel du site sera remplacé par « $SRC ». Continuer ? (oui/non) " rep
[ "$rep" = "oui" ] || { echo "Annulé."; exit 0; }

echo "→ Arrêt de l'application…"
docker compose stop app

echo "→ Restauration de la base…"
docker compose exec -T db pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists --no-owner \
  < "$SRC/base.dump"

echo "→ Restauration des images et documents…"
docker run --rm -v femmes-egalite_media:/media -v "$PWD/$SRC":/in:ro alpine \
  sh -c 'rm -rf /media/* && tar xzf /in/media.tar.gz -C /media && chown -R 1001:1001 /media'

echo "→ Redémarrage…"
docker compose start app
echo "Restauration terminée."
