import { writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { compileScene, generateRandomFace, type SceneInput } from '../../src';
import { faceLandmarks } from '../../src/face';
import { fitYaw } from '../../src/hair-grammar/repr';
import { faithfulRepresentation } from '../../src/hair-grammar/repr/build';
import { FRONTAL } from '../../src/hair-grammar/repr/builtin-refs-front';
import { registerRepresentation } from '../../src/hair-grammar/repr/registry';
import { jawBackingOf, puffProfile, sampleSpec } from '../../src/hair-grammar/puff/puff';
import { FaceParams } from '../../src/schema';
import type { RibbonProfile } from '../../src/hair-grammar/ribbon';

/**
 * Rend une couronne bouclée générée (`puff/puff.ts`) sur la tête COMPLÈTE du moteur principal, par la même chaîne que les références extraites (représentation fidèle enregistrée À L'EXÉCUTION, pas dans le registre intégré).
 * Usage : npx tsx scripts/hair-grammar/render-puff.ts <sortie.png> <graine> [couleur=#2a1d18] [largeur-px=900] [couches=ribbons|auto]
 */
const [out, seedS = '1', col = '#2a1d18', widthS = '900', layers = 'ribbons', framing = 'large'] = process.argv.slice(2);
if (!out) throw new Error('usage : render-puff.ts <sortie.png> <graine> [couleur] [largeur] [couches]');
const spec = sampleSpec(Number(seedS)); const P = puffProfile(spec); const id = `gen-puff-${seedS}`;
const rep = { ...faithfulRepresentation(id, P, { kind: 'derived', source: 'puff/puff.ts', note: `couronne bouclée générée, graine ${seedS}` }, FRONTAL), jawBacking: jawBackingOf(spec) };
registerRepresentation(rep);
const f = generateRandomFace(321, { id: 'h', transform: framing === 'large' ? { x: 430, y: 520, scale: 0.9 } : { x: 500, y: 640, scale: 0.62 }, hair: { style: 'bald', color: col, seed: 4 } } as never);
const host = f.objects[0] as unknown as { face: Record<string, unknown>; width: number; height: number };
const lm = faceLandmarks(FaceParams.parse(host.face), host.width, host.height);
const fit = fitYaw(P as RibbonProfile, rep.anchor, lm);
host.face = { ...host.face, headPose: { yawDeg: fit.yawDeg }, hair: { ...(host.face.hair as object), reference: { id, layers } } };
const sc = compileScene({ width: framing === 'large' ? 860 : 1000, height: 1000, background: '#efece6', objects: f.objects } as SceneInput);
if (!sc.ok) throw new Error(sc.issues.join('\n'));
writeFileSync(out, new Resvg(sc.svg, { fitTo: { mode: 'width', value: Number(widthS) } }).render().asPng());
console.log(id, 'lacet', fit.yawDeg, 'écart', fit.gap.toFixed(4), 'rubans', P.ribbons.length);
