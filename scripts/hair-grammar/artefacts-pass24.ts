import { mkdirSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { compileScene, generateRandomFace, type SceneInput } from '../../src';
import { faceLandmarks } from '../../src/face';
import { FaceParams } from '../../src/schema';
import { ensureGenerated, type GenFamily } from '../../src/hair-grammar/puff/generated';
import { fitYaw } from '../../src/hair-grammar/repr';
import { ensureBuiltinRepresentations } from '../../src/hair-grammar/repr/init';
import { getRepresentation } from '../../src/hair-grammar/repr/registry';
import type { RibbonProfile } from '../../src/hair-grammar/ribbon';
import { encodeRgbaPng } from './png-rgba';

/**
 * Preuves visuelles de la passe 24 : TÊTE COMPLÈTE (face + cou + cheveux) par la chaîne principale (compileScene → Resvg), jamais l'aperçu du profil seul.
 * Usage : npx tsx scripts/hair-grammar/artefacts-pass24.ts [dossier=artefacts/hair-pass24]
 *  - crown-sheet / twin-sheet : 8 graines chacune, couleurs et VISAGES différents (la jonction visage/masse doit tenir sur tous)
 *  - faces-x-seed : UNE graine sur 8 visages différents (non-régression du défaut de cale de la graine 7)
 *  - ref-vs-gen : référence extraite (rejeu fidèle) à gauche, génération de la même famille à droite
 */
ensureBuiltinRepresentations();
const dir = process.argv[2] ?? 'artefacts/hair-pass24'; mkdirSync(dir, { recursive: true });
const COL = ['#17120f', '#4a2c1c', '#14141c', '#7a3f22', '#b8923c', '#352650', '#2a1d18', '#5b1f1f'];
interface Px { w: number; h: number; px: Uint8Array }
function head(id: string, faceSeed: number, color: string, W: number): Px {
  const rep = getRepresentation(id); if (!rep?.faithful) throw new Error('représentation absente : ' + id);
  const f = generateRandomFace(faceSeed, { id: 'h', transform: { x: 430, y: 640, scale: 0.8 }, hair: { style: 'bald', color, seed: 4 } } as never);
  const host = f.objects[0] as unknown as { face: Record<string, unknown>; width: number; height: number };
  const lm = faceLandmarks(FaceParams.parse(host.face), host.width, host.height); const fit = fitYaw(rep.faithful as RibbonProfile, rep.anchor, lm);
  host.face = { ...host.face, headPose: { yawDeg: fit.yawDeg }, hair: { ...(host.face.hair as object), reference: { id, layers: 'ribbons' } } };
  const sc = compileScene({ width: 860, height: 1100, background: '#efece6', objects: f.objects } as SceneInput); if (!sc.ok) throw new Error(sc.issues.join('\n'));
  const r = new Resvg(sc.svg, { fitTo: { mode: 'width', value: W } }).render(); return { w: r.width, h: r.height, px: new Uint8Array(r.pixels) };
}
function sheet(file: string, tiles: Px[], cols: number): void {
  const w = tiles[0]!.w; const h = tiles[0]!.h; const rows = Math.ceil(tiles.length / cols); const px = new Uint8Array(w * cols * h * rows * 4).fill(239);
  tiles.forEach((t, k) => { const x0 = (k % cols) * w; const y0 = Math.floor(k / cols) * h; for (let y = 0; y < t.h; y++) px.set(t.px.subarray(y * t.w * 4, (y + 1) * t.w * 4), ((y0 + y) * w * cols + x0) * 4); });
  writeFileSync(`${dir}/${file}`, encodeRgbaPng(px, w * cols, h * rows)); console.log(file, w * cols, 'x', h * rows);
}
const gen = (fam: GenFamily, seed: number): string => ensureGenerated(fam, seed).id;
const W = 420;
sheet('crown-sheet.png', [1, 2, 3, 4, 5, 6, 7, 8].map((s, i) => head(gen('puff', s), 321 + 7 * i, COL[i]!, W)), 4);
sheet('twin-sheet.png', [1, 2, 3, 4, 5, 6, 7, 8].map((s, i) => head(gen('twin', s), 321 + 7 * i, COL[i]!, W)), 4);
sheet('faces-x-seed-crown7.png', [0, 1, 2, 3, 4, 5, 6, 7].map((i) => head(gen('puff', 7), 12 + 3 * i, COL[i]!, W)), 4);
sheet('faces-x-seed-twin3.png', [0, 1, 2, 3, 4, 5, 6, 7].map((i) => head(gen('twin', 3), 12 + 3 * i, COL[i]!, W)), 4);
sheet('ref-vs-gen.png', [head('ref-h43-curly_twin_puffs', 321, '#17120f', W), head(gen('twin', 2), 321, '#17120f', W), head('ref-h14-curly_afro_crown', 321, '#17120f', W), head(gen('puff', 2), 321, '#17120f', W)], 4);
