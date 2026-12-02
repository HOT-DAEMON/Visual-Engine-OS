#!/usr/bin/env bash
# Reproduit les planches de artefacts/body-17 (itération 17). Prérequis : npm ci, Python 3 + Pillow. ≈ 30 rendus de ≈ 8 s sur un cœur (≈ 5 min), plus les balayages de mesure ci-dessous (≈ 10 min).
set -euo pipefail
cd "$(dirname "$0")/.."
D=/tmp/v17; mkdir -p $D artefacts/body-17
shot() { npx tsx scripts/body-17/overlay-markers.ts "$@" >> $D/shots.jsonl; }
: > $D/shots.jsonl
for a in baby child teenFemale adultMale obese elderMale; do shot $a 11 $D/$a-0.png 90 0 1; shot $a 11 $D/$a-auto.png 90 auto 1; done   # planches 01 et 02 : profil avant / après, repères tracés
for y in 45 135; do shot adultMale 3 $D/h3-$y-0.png $y 0 0; shot adultMale 3 $D/h3-$y-auto.png $y auto 0; done                         # planche 03 : tête entière à 45° et 135°
shot adultMale 3 $D/h3-90-0.png 90 0 1; shot adultMale 3 $D/h3-90-auto.png 90 auto 1
npx tsx scripts/body-17/ear-shoulder-numbers.ts 3,11,42 > $D/ear-shoulder.jsonl                                                       # planche 04 : 13 archétypes × 3 hôtes
npx tsx scripts/body-17/head-neck-center.ts 3,11,42 > $D/head-neck-center.jsonl
npx tsx scripts/body-17/neck-center-px.ts '[["adultMale",3,0],["adultMale",3,1],["adultMale",11,0],["adultMale",11,1],["adultMale",42,0],["adultMale",42,1]]' 90 > $D/neck-center-px.jsonl
ARCHS='baby,toddler,child,teenFemale,teenMale,adultFemale,adultMale,thin,obese,muscular,veryMuscular,elderFemale,elderMale'
cases() { node -e "const a='$ARCHS'.split(',');const c=[];for(const y of [$1])for(const h of [11,3])for(const r of a)c.push([r,h,y,'auto',1,1,'auto']);console.log(JSON.stringify(c))"; }
npx tsx scripts/body-16/neck-top-numbers.ts "$(cases 90)" > $D/necktop-90.jsonl                                                       # balayage haut du cou : 13 archétypes × 2 hôtes
npx tsx scripts/body-16/neck-top-numbers.ts "$(cases 45,135)" > $D/necktop-45-135.jsonl
python3 scripts/body-17/plates.py $D artefacts/body-17
