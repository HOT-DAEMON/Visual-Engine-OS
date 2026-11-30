/** Planches de l'itération 12 : rend la figure de dos (tête 3D + corps) de 7 archétypes depuis le dépôt `root`, étiquetées `tag` (avant/apres), et le cou d'hôte raccourci de 0/30/60 %. Usage : tsx scripts/body-12/shot-set.ts <racine> <tag> <dossier>. */
import { mkdirSync, writeFileSync } from 'node:fs';
const [root = process.cwd(), tag = 'apres', out = '/tmp/b12/art'] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const { backFigure, backPng } = await import(`${root}/scripts/lib/figure-back.ts`);
for (const a of ['baby', 'toddler', 'child', 'teenFemale', 'adultMale', 'veryMuscular', 'elderFemale']) writeFileSync(`${out}/${tag}-${a}.png`, backPng(backFigure(a, 11, 180, '40 -10 300 330', 900)));
if (tag === 'apres') for (const cut of [0, 0.3, 0.6]) writeFileSync(`${out}/hote-${Math.round(cut * 100)}-baby.png`, backPng(backFigure('baby', 11, 180, '40 -10 300 330', 900, 0.12, { neckShorten: cut })));
console.log(tag, 'ok');
