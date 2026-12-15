import { writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { compileScene, generateRandomFace, type SceneInput } from '../../src';
import { faceLandmarks } from '../../src/face';
import { FaceParams } from '../../src/schema';
import { ensureGenerated, type GenFamily } from '../../src/hair-grammar/puff/generated';
import { fitYaw } from '../../src/hair-grammar/repr';
import type { RibbonProfile } from '../../src/hair-grammar/ribbon';

/**
 * Rend UNE coiffure générée (`gen:<famille>:<graine>`) sur la tête complète du moteur principal (compileScene → Resvg), cadrage large (cheveux longs visibles).
 * Usage : npx tsx scripts/hair-grammar/render-gen.ts <sortie.png> <famille> <graine> [graine-visage=321] [largeur-px=900] [couleur=#2a1d18] [couches=ribbons|auto] [pointe=#rrggbb|-] [portée-dégradé=0.6] [palette=engine|rich]
 * `pointe` : couleur des pointes (`hair.look.tipColor`) → dégradé racine → pointe honoré par la couche de rubans (docs/HAIR-COLOR-RENDER.md).
 */
const [out, fam = 'braid', seedS = '1', faceS = '321', widthS = '900', col = '#2a1d18', layers = 'ribbons', tip = '-', reachS = '0.6', pal = 'engine'] = process.argv.slice(2);
if (!out) throw new Error('usage : render-gen.ts <sortie.png> <famille> <graine> [graine-visage] [largeur] [couleur] [couches]');
const rep = ensureGenerated(fam as GenFamily, Number(seedS)); const P = rep.faithful as RibbonProfile;
const f = generateRandomFace(Number(faceS), { id: 'h', transform: { x: 430, y: 470, scale: 0.62 }, hair: { style: 'bald', color: col, seed: 4 } } as never);
const host = f.objects[0] as unknown as { face: Record<string, unknown>; width: number; height: number };
const lm = faceLandmarks(FaceParams.parse(host.face), host.width, host.height); const fit = fitYaw(P, rep.anchor, lm);
host.face = { ...host.face, headPose: { yawDeg: fit.yawDeg }, hair: { ...(host.face.hair as object), ...(tip !== '-' ? { look: { tipColor: tip, tipReach: Number(reachS) } } : {}), reference: { id: rep.id, layers, ...(pal === 'rich' ? { colors: 'rich' } : {}) } } };
const sc = compileScene({ width: 860, height: 1100, background: '#efece6', objects: f.objects } as SceneInput);
if (!sc.ok) throw new Error(sc.issues.join('\n'));
writeFileSync(out, new Resvg(sc.svg, { fitTo: { mode: 'width', value: Number(widthS) } }).render().asPng());
console.log(rep.id, 'lacet', fit.yawDeg, 'écart', fit.gap.toFixed(4), 'rubans', P.ribbons.length, 'masses', P.solids.length, 'tons', P.tones.length);
