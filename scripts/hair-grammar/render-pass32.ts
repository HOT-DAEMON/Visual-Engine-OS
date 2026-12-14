import { mkdirSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { compileScene, generateRandomFace, type SceneInput } from '../../src';
import { faceLandmarks } from '../../src/face';
import { FaceParams } from '../../src/schema';
import { generatedRepresentation, type GenFamily } from '../../src/hair-grammar/puff/generated';
import { fitYaw, registerRepresentation } from '../../src/hair-grammar/repr';
import { faithfulRepresentation } from '../../src/hair-grammar/repr/build';
import type { HairRepresentation } from '../../src/hair-grammar/repr/types';
import type { RibbonProfile } from '../../src/hair-grammar/ribbon';
import { buildSleek } from '../../src/hair-grammar/sleek/build';
import { sleekProfileOf } from '../../src/hair-grammar/sleek/profile';
import { sampleSleek } from '../../src/hair-grammar/sleek/spec';
import { bobToSleek, sampleBob } from '../../src/hair-grammar/bob/spec';
import { bobProfileOf } from '../../src/hair-grammar/bob/profile';

/**
 * Rendu de têtes complètes pour la passe 32. Comme render-pass31.ts, avec un mode `legacy` qui rejoue le rendu des passes 30-31 À PARTIR DES MÊMES GRAINES :
 * reflet en lentille par mèche (`legacyLens`) et, pour le carré, nuque en aplat (gris du ton le plus sombre, sans marches). Sert aux planches avant / après des artefacts.
 * Usage : npx tsx scripts/hair-grammar/render-pass32.ts <dossier> <sleek|bob> <graines : 1,2,3> [visage=321] [couleur=#2a1d18] [largeur=860] [legacy]
 */
const [dir, family, seedArg, faceArg, colorArg, widthArg, mode] = process.argv.slice(2);
if (!dir || !family || !seedArg) throw new Error('usage : render-pass32.ts <dossier> <sleek|bob> <graines> [visage] [couleur] [largeur] [legacy]');
mkdirSync(dir, { recursive: true });
const faceSeed = Number(faceArg ?? 321); const color = colorArg ?? '#2a1d18'; const width = Number(widthArg ?? 860); const legacy = mode === 'legacy';

function repOf(fam: GenFamily, seed: number): HairRepresentation {
  const base = generatedRepresentation(fam, seed); if (!legacy) { registerRepresentation(base); return base; }
  const id = `${base.id}:legacy`;
  if (fam === 'sleek') { const S = sampleSleek(seed); const P = sleekProfileOf(buildSleek({ ...S, mat: { ...S.mat, legacyLens: true } })); const rep = { ...base, id, faithful: faithfulRepresentation(id, P, base.provenance, base.anchor).faithful }; registerRepresentation(rep); return rep; }
  const S = bobToSleek(sampleBob(seed)); const B = buildSleek({ ...S, mat: { ...S.mat, legacyLens: true } }); const P = bobProfileOf(B);
  const rep = { ...base, id, faithful: faithfulRepresentation(id, P, base.provenance, base.anchor).faithful, jawBackingBands: undefined, jawBackingGray: Math.min(...P.tones.map((t) => t.gray)) }; registerRepresentation(rep); return rep;
}
export function shot(fam: GenFamily, seed: number): Buffer {
  const f = generateRandomFace(faceSeed, { id: 'h', transform: { x: 430, y: 470, scale: 0.62 }, hair: { style: 'bald', color, seed: 4 } } as never);
  const host = f.objects[0] as unknown as { face: Record<string, unknown>; width: number; height: number };
  const rep = repOf(fam, seed); const P = rep.faithful as RibbonProfile; const lm = faceLandmarks(FaceParams.parse(host.face), host.width, host.height); const fit = fitYaw(P, rep.anchor, lm);
  host.face = { ...host.face, headPose: { yawDeg: fit.yawDeg }, hair: { ...(host.face.hair as object), reference: { id: rep.id, layers: 'ribbons' } } };
  const sc = compileScene({ width: 860, height: 1100, background: '#efece6', objects: f.objects } as SceneInput); if (!sc.ok) throw new Error(sc.issues.join('\n'));
  return new Resvg(sc.svg, { fitTo: { mode: 'width', value: width } }).render().asPng() as Buffer;
}
for (const s of seedArg.split(',').map(Number)) writeFileSync(`${dir}/${family}-${s}.png`, shot(family as GenFamily, s));
console.log('ok', family, seedArg, legacy ? '(legacy)' : '');
