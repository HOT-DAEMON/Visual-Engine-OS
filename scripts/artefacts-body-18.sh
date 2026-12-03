#!/usr/bin/env bash
# Reproduit les planches de artefacts/body-18 (itération 18). Prérequis : npm ci, Python 3 + Pillow. ≈ 45 rendus de 8 à 11 s sur un cœur (≈ 8 min) plus les balayages de mesure (≈ 15 min).
set -euo pipefail
cd "$(dirname "$0")/.."
D=/tmp/v18; mkdir -p $D artefacts/body-18/data
O() { npx tsx scripts/body-18/overlay.ts "$@" >> $D/shots.jsonl; }
F() { npx tsx scripts/body-18/fullfigure.ts "$@" >> $D/full.jsonl; }
: > $D/shots.jsonl; : > $D/full.jsonl
# planche 01 : orientation de la tête, repères tracés (rouge = creux sternal = avant du corps), ancien / corrigé, hôtes 11 et 3
O adultMale 11 $D/h11-old.png 90 0 old; O adultMale 11 $D/h11-fix.png 90 0 fix; O adultMale 3 $D/h3-old.png 90 0 old; O adultMale 3 $D/h3-fix.png 90 0 fix
# planche 02 : tête entière à 45° et 135°, ancien / corrigé (hôte 3), sans repères
for y in 45 135; do O adultMale 3 $D/h3-$y-old.png $y 0 old 0; O adultMale 3 $D/h3-$y-fix.png $y 0 fix 0; done
# planche 03 : recul de la tête (aucun / auto = bord de la bande normale / plumb = oreille à l'aplomb de l'acromion), ligne de plomb jaune
for m in 0 auto plumb; do O adultMale 11 $D/h11-m$m.png 90 $m fix; done; for m in 0 auto; do O elderMale 11 $D/el-m$m.png 90 $m fix; done
# planche 06 : figures entières corrigées à 45°, 90°, 135° et ancien rendu à 90°
for y in 45 90 135; do F adultMale 11 $y $D/full-$y.png 0 fix; done; F adultMale 11 90 $D/full-90-old.png 0 old
# mesures
npx tsx scripts/body-18/ear-shoulder-numbers.ts 3,11,42 > $D/ear-shoulder.jsonl
node -e "console.log(JSON.stringify([...[11,3,42].flatMap(h=>[45,90].flatMap(y=>[0,1].map(a=>['adultMale',h,y,a]))),...[3,11].flatMap(h=>['adultFemale','teenFemale','elderFemale','elderMale','child','thin','obese'].map(r=>[r,h,90,1]))]))" > $D/tint-cases.json
npx tsx scripts/body-18/tint-profile-numbers.ts "$(cat $D/tint-cases.json)" > $D/tint.jsonl
ARCHS='baby,toddler,child,teenFemale,teenMale,adultFemale,adultMale,thin,obese,muscular,veryMuscular,elderFemale,elderMale'
cases() { node -e "const a='$ARCHS'.split(',');const c=[];for(const y of [$1])for(const h of [11,3])for(const r of a)c.push([r,h,y,'auto',1,1,0]);console.log(JSON.stringify(c))"; }
npx tsx scripts/body-16/neck-top-numbers.ts "$(cases 90)" > $D/necktop-90.jsonl
npx tsx scripts/body-16/neck-top-numbers.ts "$(cases 45)" > $D/necktop-45.jsonl
npx tsx scripts/body-16/neck-top-numbers.ts "$(cases 135)" > $D/necktop-135.jsonl
node -e "const a='$ARCHS'.split(',');const c=[];for(const h of [11,3])for(const r of a)c.push([r,h,90,0.12,1,0,0]);console.log(JSON.stringify(c))" > $D/nolean-cases.json
npx tsx scripts/body-16/neck-top-numbers.ts "$(cat $D/nolean-cases.json)" > $D/necktop-nolean-raise012-90.jsonl
npx tsx scripts/body-16/neck-top-numbers.ts "$(node -e "const a='$ARCHS'.split(',');const c=[];for(const h of [11,3])for(const r of a)c.push([r,h,90,'auto',1,1,'auto']);console.log(JSON.stringify(c))")" > $D/necktop-auto-90.jsonl
python3 scripts/body-18/plates.py $D artefacts/body-18
cp $D/*.jsonl artefacts/body-18/data/
