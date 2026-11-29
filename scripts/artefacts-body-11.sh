#!/bin/sh
# Gros plans AVANT / APRÈS de l'itération 11 : `scripts/artefacts-body-11.sh apres` sur le code courant ; pour `avant`, mettre de côté les modifications suivies (git stash) avant de lancer.
set -e
W=${1:-apres}; Z="npx tsx scripts/body-refs/zoom-shot.ts"; O=artefacts/body-11
for a in adultMale veryMuscular; do $Z $a 90 -0.7,0.2,1.4,0.9 $O/01-deltoide-profil-$W-$a.png 600; done
for a in adultMale teenFemale; do $Z $a 180 -0.9,0.0,1.8,1.7 $O/02-dos-$W-$a.png 640; done
