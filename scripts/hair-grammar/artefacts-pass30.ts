import { mkdirSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { compileScene, generateRandomFace, type SceneInput } from '../../src';
import { faceLandmarks } from '../../src/face';
import { FaceParams } from '../../src/schema';
import { ensureGenerated } from '../../src/hair-grammar/puff/generated';
import { fitYaw } from '../../src/hair-grammar/repr';
import type { RibbonProfile } from '../../src/hair-grammar/ribbon';

/**
 * Artefacts de la passe 30 (famille « sleek ») : têtes complètes, plusieurs graines / visages / couleurs (la rotation n'est pas montrée : une référence de FACE n'est restituée qu'à lacet ≈ 0°, sinon repli procédural — limite du moteur, docs/HAIR-PASS30-REMAINING.md), matière à fort grossissement, dessin à plat de la seule matière d'une mèche.
 * Usage : npx tsx scripts/hair-grammar/artefacts-pass30.ts <dossier>  (les planches sont assemblées ensuite par scripts/hair-grammar/artefacts-pass30.py)
 */
const dir = process.argv[2] ?? 'artefacts/hair-pass30/heads'; mkdirSync(dir, { recursive: true });
function shot(seed: number, faceSeed: number, color: string, yawDelta: number, width: number, bald = false): Buffer {
  const rep = ensureGenerated('sleek', seed); const P = rep.faithful as RibbonProfile;
  const f = generateRandomFace(faceSeed, { id: 'h', transform: { x: 430, y: 470, scale: 0.62 }, hair: { style: 'bald', color, seed: 4 } } as never);
  const host = f.objects[0] as unknown as { face: Record<string, unknown>; width: number; height: number };
  if (!bald) { const lm = faceLandmarks(FaceParams.parse(host.face), host.width, host.height); const fit = fitYaw(P, rep.anchor, lm); host.face = { ...host.face, headPose: { yawDeg: fit.yawDeg + yawDelta }, hair: { ...(host.face.hair as object), reference: { id: rep.id, layers: 'ribbons' } } }; }
  const sc = compileScene({ width: 860, height: 1100, background: '#efece6', objects: f.objects } as SceneInput); if (!sc.ok) throw new Error(sc.issues.join('\n'));
  return new Resvg(sc.svg, { fitTo: { mode: 'width', value: width } }).render().asPng() as Buffer;
}
for (let s = 1; s <= 12; s++) writeFileSync(`${dir}/seed-${s}.png`, shot(s, 321, '#2a1d18', 0, 860));
for (const [i, fs] of [321, 55, 902, 1414].entries()) writeFileSync(`${dir}/face-${i}.png`, shot(5, fs, '#2a1d18', 0, 860));
for (const [n, c] of [['noir', '#0d0d12'], ['brun', '#4a2c1c'], ['chatain', '#8a5a3c'], ['roux', '#b22222']] as const) writeFileSync(`${dir}/color-${n}.png`, shot(5, 321, c, 0, 860));
writeFileSync(`${dir}/detail-4x.png`, shot(2, 321, '#2a1d18', 0, 2580));
writeFileSync(`${dir}/bald.png`, shot(2, 321, '#2a1d18', 0, 860, true));
console.log('ok');
