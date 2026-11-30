#!/usr/bin/env bash
# Planches de l'itération 13. Usage : scripts/artefacts-body-13.sh [deltoide|sweep|col|compose|all]   (≈ 10 min au total sur 1 cœur ; les rendus sont lourds)
set -euo pipefail
W=${WORK:-/tmp/b13/art}; mkdir -p "$W"; Z="npx tsx scripts/body-13/zoom-shot-diag.ts"; BOX=-0.7,0.2,1.4,0.9
delt() { $Z veryMuscular 90 $BOX $W/d-base.png 600; DROP='deltoid\.[LR]$' $Z veryMuscular 90 $BOX $W/d-sans-masse.png 600; DROP='triceps\.long' $Z veryMuscular 90 $BOX $W/d-sans-triceps-long.png 600; DROP='biceps\.long' $Z veryMuscular 90 $BOX $W/d-sans-biceps-long.png 600; REACH=0.001 $Z veryMuscular 90 $BOX $W/d-sans-ombre-portee.png 600; }
sweep() { git apply scripts/body-13/limb-t0-experiment.patch; trap 'git apply -R scripts/body-13/limb-t0-experiment.patch' EXIT
  for t in 0 0.1 0.2 0.3; do MU_T0=$t $Z veryMuscular 90 $BOX $W/t0-$t-profil.png 600; done
  for t in 0 0.2; do MU_T0=$t $Z veryMuscular 0 -1.2,0.1,1.2,1.5 $W/t0-$t-face.png 600; done; }
col() { npx tsx scripts/body-13/col-plates.ts $W; }
case "${1:-all}" in deltoide) delt;; sweep) sweep;; col) col;; compose) python3 scripts/body-13/compose-plates.py $W artefacts/body-13;; all) delt; sweep; col; python3 scripts/body-13/compose-plates.py $W artefacts/body-13;; esac
