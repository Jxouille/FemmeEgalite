#!/usr/bin/env bash
# Démo statique pour GitHub Pages : site public + copie navigable de l'administration (compte éditrice).
#
#   bash scripts/static/export.sh             # génère build/static (le site doit tourner : docker compose up -d)
#   bash scripts/static/export.sh --publier   # … puis publie sur la branche gh-pages du dépôt GitHub
#
# Adresse de la démo : https://<compte>.github.io/<dépôt>/
set -euo pipefail
cd "$(dirname "$0")/../.."
set -a; . ./.env; set +a

REMOTE=$(git remote get-url origin)
COMPTE=$(echo "$REMOTE" | sed -E 's#.*github.com[:/]([^/]+)/.*#\1#' | tr '[:upper:]' '[:lower:]')
DEPOT=$(echo "$REMOTE" | sed -E 's#.*/([^/]+)(\.git)?$#\1#; s#\.git$##')
BASE="/$DEPOT"
SITE="https://$COMPTE.github.io/$DEPOT"
SOURCE="${SOURCE:-http://localhost:3000}"

echo "→ Export du site public ($SOURCE → $SITE)"
.venv/bin/python scripts/static/export.py --source "$SOURCE" --base "$BASE" --site "$SITE"
echo "→ Copie de l'administration (compte éditrice)"
node --env-file=.env scripts/static/admin-demo.mjs --source "$SOURCE" --base "$BASE"

if [ "${1:-}" = "--publier" ]; then
  echo "→ Publication sur la branche gh-pages"
  HELPER=$(git config --get credential.helper || true)
  cd build/static
  rm -rf .git
  git init -q -b gh-pages
  git add -A
  git -c user.name="$(git -C ../.. config user.name)" -c user.email="$(git -C ../.. config user.email)" \
    commit -q -m "Démo statique du site Femmes Égalité ($(date +%Y-%m-%d))"
  git ${HELPER:+-c credential.helper="$HELPER"} push -f "$REMOTE" gh-pages
  rm -rf .git
  echo "Publié : $SITE/  (activez GitHub Pages sur la branche gh-pages si ce n'est pas déjà fait)"
fi
