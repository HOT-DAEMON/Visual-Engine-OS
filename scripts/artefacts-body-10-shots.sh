#!/usr/bin/env bash
# Usage : scripts/artefacts-body-10-shots.sh <arbre> <dossier de sortie>
# Mêmes cadrages sur l'arbre « avant » (commit dbd5b51, fin de l'itération 09) et « après ». Le script hand-shot.ts est copié dans l'arbre « avant » (il n'utilise que des API présentes aux deux).
set -e
T="$1"; O="$2"; mkdir -p "$O/fig"; cd "$T"
H="npx tsx scripts/body-refs/hand-shot.ts"
for a in adultMale veryMuscular adultFemale child; do
  for v in dos paume; do $H $a $v "$O/main-$v-$a.png" 560 | tail -1; done
done
if [ -n "$ONLY" ]; then exit 0; fi # ONLY=mains : seulement les mains ouvertes
Z="npx tsx scripts/body-refs/zoom-shot.ts"
for a in adultMale muscular; do
  $Z $a 180 0.85,2.7,0.9,1.15 "$O/repos-dos-$a.png" 520 | tail -1
  $Z $a 0 0.85,2.7,0.9,1.15 "$O/repos-face-$a.png" 520 | tail -1
done
npx tsx scripts/artefacts-body-08-figure.ts "$O/fig" | tail -1
