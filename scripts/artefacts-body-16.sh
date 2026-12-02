#!/usr/bin/env bash
# Reproduit les planches de artefacts/body-16 (itération 16). Prérequis : npm ci, Python 3 + Pillow. Chaque rendu du corps dure ≈ 15 s (≈ 40 rendus, ≈ 12 min sur un cœur).
set -euo pipefail
cd "$(dirname "$0")/.."
D=/tmp/v16; mkdir -p $D artefacts/body-16
V='40 -10 300 330'
for h in 3 11; do for y in 0 45 90 135; do
  npx tsx scripts/body-16/shot.ts adultMale $h $y 0.12 $D/b$h-$y.png 0 "$V" 0     # AVANT : raise 0,12, sans ancrage, sans neckLean
  npx tsx scripts/body-16/shot.ts adultMale $h $y auto $D/a$h-$y.png 1 "$V" 1     # APRÈS : ancrage + neckLean 1 + remontée auto
done; done
for a in baby child teenFemale adultFemale obese elderMale; do npx tsx scripts/body-16/shot.ts $a 11 90 auto $D/arch-$a-90.png 1 "$V" 1; done
npx tsx scripts/body-16/shot.ts baby 11 90 auto $D/baby-lean0.png 1 "$V" 0
npx tsx scripts/body-16/shot.ts baby 11 90 0.12 $D/baby-old.png 0 "$V" 0
npx tsx scripts/body-16/parts.ts adultMale 3 90 0.12 $D/p3 0
npx tsx scripts/body-16/axis-numbers.ts 1 11 > $D/axis.jsonl
npx tsx scripts/body-16/tint-numbers.ts '[["adultMale",3,0],["adultMale",3,1],["adultMale",11,0],["adultMale",11,1],["adultMale",5,0],["adultMale",5,1],["adultMale",7,0],["adultMale",7,1],["adultMale",20,0],["adultMale",20,1],["adultMale",31,0],["adultMale",31,1]]' > $D/tint.jsonl
# étiquettes « bord plat » des planches 01 et 02 : avant (raise 0,12) puis après (ancrage + neckLean 1 + remontée auto)
npx tsx scripts/body-16/neck-top-numbers.ts '[["adultMale",3,0,0.12,1],["adultMale",3,45,0.12,1],["adultMale",3,90,0.12,1],["adultMale",3,135,0.12,1],["adultMale",11,0,0.12,1],["adultMale",11,45,0.12,1],["adultMale",11,90,0.12,1],["adultMale",11,135,0.12,1]]' > $D/necktop-before.jsonl
npx tsx scripts/body-16/neck-top-numbers.ts '[["adultMale",3,0,"auto",1,1],["adultMale",3,45,"auto",1,1],["adultMale",3,90,"auto",1,1],["adultMale",3,135,"auto",1,1],["adultMale",11,45,"auto",1,1],["adultMale",11,90,"auto",1,1],["adultMale",11,135,"auto",1,1]]' > $D/necktop-after.jsonl
python3 - <<'PY'
from PIL import Image
D='/tmp/v16'
names=['baby','child','teenFemale','adultFemale','obese','elderMale']
ims=[Image.open(f'{D}/arch-{n}-90.png').convert('RGB').crop((150,0,700,620)).resize((330,372)) for n in names]
w=Image.new('RGB',(990,744)); [w.paste(im,(330*(i%3),372*(i//3))) for i,im in enumerate(ims)]; w.save(f'{D}/arch-check.png')
ims=[Image.open(f'{D}/{x}.png').convert('RGB').crop((150,0,700,620)).resize((330,372)) for x in ('baby-old','baby-lean0','arch-baby-90')]
w=Image.new('RGB',(990,372)); [w.paste(im,(330*i,0)) for i,im in enumerate(ims)]; w.save(f'{D}/baby-cmp.png')
c=[Image.open(f'{D}/p3-{k}.png').convert('RGB').crop((250,0,700,520)) for k in ('body','head','both')]
w=Image.new('RGB',(1350,520)); [w.paste(im,(450*i,0)) for i,im in enumerate(c)]; w.save(f'{D}/p3-trio.png')
PY
python3 scripts/body-16/plates.py $D artefacts/body-16
