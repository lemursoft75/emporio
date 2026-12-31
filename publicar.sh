#!/usr/bin/env bash
# Compila y publica dist/ en la rama gh-pages, que es la que muestra GitHub Pages.
set -euo pipefail
cd "$(dirname "$0")"
npm run build
t=$(mktemp -d); trap 'rm -rf "$t"' EXIT
cp -r dist/. "$t"; touch "$t/.nojekyll"
export GIT_INDEX_FILE="$t/.indice"
git --work-tree="$t" add -A -- . ':!.indice' ':!.indice.lock'
arbol=$(git write-tree); unset GIT_INDEX_FILE
git fetch -q origin gh-pages 2>/dev/null && padre="-p FETCH_HEAD" || padre=""
if [ -n "$padre" ] && [ "$(git rev-parse 'FETCH_HEAD^{tree}')" = "$arbol" ]; then echo "Sin cambios que publicar."; exit; fi
c=$(git commit-tree "$arbol" $padre -m "${1:-Publicar $(git rev-parse --short HEAD)}")
git push origin "$c:refs/heads/gh-pages"
