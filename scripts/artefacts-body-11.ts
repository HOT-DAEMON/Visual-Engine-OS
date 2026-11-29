/** Planches de PREUVE de l'itération 11 (`npx tsx scripts/artefacts-body-11.ts`) : tête de dos (figures complètes), raccord de nuque, recalage de la tête 3D, négatifs de la couche de vérification. Les gros plans avant/après du deltoïde et du dos sont produits par scripts/artefacts-body-11.sh. */
import { writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { compileScene, generateRandomFace, SceneSpec } from '../src';
import { head3dPlacement } from '../src/body/head-back';
import { hostFace } from '../src/render/face';
import { head3dSubject } from '../src/render/head-3d';
import { backFigure, backPng, T } from './lib/figure-back';

const OUT = 'artefacts/body-11', put = (f: string, b: Buffer): void => { writeFileSync(`${OUT}/${f}`, b); console.log('ok', f); };
const UP = '40 -10 300 330';
put('03-dos-complet-avec-tete-adultMale.png', backPng(backFigure('adultMale', 11, 180, '0 -10 380 760', 760)));
put('03-dos-complet-avec-tete-teenFemale.png', backPng(backFigure('teenFemale', 11, 180, '0 -10 380 760', 760)));
for (const n of ['adultMale', 'veryMuscular', 'teenFemale', 'adultFemale', 'child', 'baby', 'elderFemale']) put(`04-tete-de-dos-${n}.png`, backPng(backFigure(n, 11, 180, UP, 700)));
put('05-raccord-nuque-sans-cou-remonte.png', backPng(backFigure('adultMale', 11, 180, '110 -5 160 200', 640, 0)));
put('05-raccord-nuque-avec-cou-remonte.png', backPng(backFigure('adultMale', 11, 180, '110 -5 160 200', 640, 0.12)));
put('07-negatif-tete-decalee-12-unites.png', backPng(backFigure('adultMale', 11, 180, UP, 700, 0.12, { headDx: 12 })));
put('07-negatif-tete-trop-grande-x1-8.png', backPng(backFigure('adultMale', 11, 180, UP, 700, 0.12, { headScale: 1.8 })));
// Recalage : hôte seul (fantôme) et tête 3D de lacet 0 superposés, plusieurs graines (planche 06) — la tête 3D doit recouvrir l'hôte (yeux, largeur du crâne).
for (const seed of [11, 3, 42]) {
  const f = generateRandomFace(seed, { id: 'f', transform: T }), base = { width: 380, height: 300, background: '#3b4157' };
  const host = SceneSpec.parse({ ...base, objects: f.objects }).objects.find((o) => o.kind === 'host') as never, { lm } = hostFace(host), { spec } = head3dSubject(host, { skull: {}, variation: undefined, hair: undefined, hairline: 'host' } as never);
  const pl = head3dPlacement(T, lm.H, lm.eyeY, (spec as unknown as { eye: { y: number } }).eye.y);
  const both = compileScene({ ...base, objects: [...f.objects, { kind: 'head_3d', id: 't0', host: 'f', yaw: 0, pitch: 0, resolution: 2, transform: pl }] } as never), hostOnly = compileScene({ ...base, objects: f.objects } as never);
  if (!both.ok || !hostOnly.ok) throw new Error('scène');
  const png = (s: string) => new Resvg(s, { fitTo: { mode: 'width', value: 380 } }).render().asPng();
  const a = png(hostOnly.svg).toString('base64'), b = png(both.svg).toString('base64');
  const sheet = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="760" height="300"><image x="0" y="0" width="380" height="300" xlink:href="data:image/png;base64,${a}"/><image x="380" y="0" width="380" height="300" xlink:href="data:image/png;base64,${b}"/></svg>`;
  put(`06-recalage-tete-3d-graine${seed}.png`, Buffer.from(new Resvg(sheet).render().asPng()));
}
