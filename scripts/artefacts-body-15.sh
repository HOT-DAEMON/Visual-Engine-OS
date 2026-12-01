#!/usr/bin/env bash
# Reproduit les planches de artefacts/body-15 (itération 15). Prérequis : npm ci, Python 3 + Pillow. Chaque rendu du corps dure ≈ 25–40 s (12 rendus).
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p /tmp/v
for y in 0 90 150; do
  npx tsx scripts/body-15/noneck-shot.ts adultMale 11 $y 0.12 /tmp/v/nn-$y.png
  npx tsx scripts/body-14/view-shot.ts adultMale 11 $y 0 /tmp/v/a-clip-$y.png "40 -10 300 330" 0.01
  npx tsx scripts/body-14/view-shot.ts adultMale 11 $y 0 /tmp/v/a-noclip-$y.png
  npx tsx scripts/body-15/noneck-shot.ts adultMale 3 $y 0.12 /tmp/v/nn3-$y.png
  npx tsx scripts/body-14/view-shot.ts adultMale 3 $y 0 /tmp/v/old3-$y.png "40 -10 300 330" 0.01
done
# l'essai de fondu rejeté (planche 05) n'a plus de code : il a été produit avec un masque en dégradé temporaire (voir la doc §3) ; la planche est conservée comme preuve.
python3 scripts/body-15/plates.py /tmp/v artefacts/body-15
