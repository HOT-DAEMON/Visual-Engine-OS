#!/usr/bin/env bash
# Planches et mesures de l'itération 12. Usage : scripts/artefacts-body-12.sh [commit-avant]   (défaut : 3a0bcf4, dernier commit de l'itération 11)
set -euo pipefail
BEFORE="${1:-3a0bcf4}"; OUT=/tmp/b12/art; mkdir -p "$OUT"; OLD=$(mktemp -d)/old
git worktree add -q "$OLD" "$BEFORE"; ln -s "$PWD/node_modules" "$OLD/node_modules"; cp scripts/lib/figure-back.ts "$OLD/scripts/lib/figure-back.ts"; cp scripts/body-12/shot-set.ts "$OLD/shot-set.ts"
(cd "$OLD" && npx tsx shot-set.ts "$OLD" avant "$OUT"); cp scripts/body-12/shot-set.ts .shot-set.ts; npx tsx .shot-set.ts "$PWD" apres "$OUT"; rm -f .shot-set.ts
git worktree remove --force "$OLD"
python3 scripts/body-12/compose-plates.py "$OUT" artefacts/body-12
npx tsx scripts/body-12/collar-calib.ts; npx tsx scripts/body-12/neck-onset.ts; npx tsx scripts/body-12/neck-host.ts
