import { mkdirSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { compileScene, generateRandomFace, type SceneInput } from '../../src';
import { faceLandmarks } from '../../src/face';
import { FaceParams } from '../../src/schema';
import { ensureGenerated, type GenFamily } from '../../src/hair-grammar/puff/generated';
import { fitYaw } from '../../src/hair-grammar/repr';
import type { RibbonProfile } from '../../src/hair-grammar/ribbon';

/**
 * Rend plusieurs graines d'une famille générée sur la tête complète du moteur (une PNG par graine, même cadrage que `render-gen.ts`) : matière des planches-contact de la passe 28 (`artefacts/hair-pass28/`).
 * Usage : npx tsx scripts/hair-grammar/render-seeds.ts <dossier> <famille> <graine,graine,…> [graine-visage=321] [largeur-px=520] [couleur=#2a1d18]
 */
const [dir, fam = 'buns', seeds = '1', faceS = '321', widthS = '520', col = '#2a1d18'] = process.argv.slice(2);
if (!dir) throw new Error('usage : render-seeds.ts <dossier> <famille> <graines> [graine-visage] [largeur] [couleur]');
mkdirSync(dir, { recursive: true });
for (const sd of seeds.split(',').map(Number)) {
  const rep = ensureGenerated(fam as GenFamily, sd); const P = rep.faithful as RibbonProfile;
  const f = generateRandomFace(Number(faceS), { id: 'h', transform: { x: 430, y: 470, scale: 0.62 }, hair: { style: 'bald', color: col, seed: 4 } } as never);
  const host = f.objects[0] as unknown as { face: Record<string, unknown>; width: number; height: number };
  const lm = faceLandmarks(FaceParams.parse(host.face), host.width, host.height); const fit = fitYaw(P, rep.anchor, lm);
  host.face = { ...host.face, headPose: { yawDeg: fit.yawDeg }, hair: { ...(host.face.hair as object), reference: { id: rep.id, layers: 'ribbons' } } };
  const sc = compileScene({ width: 860, height: 1100, background: '#efece6', objects: f.objects } as SceneInput);
  if (!sc.ok) throw new Error(sc.issues.join('\n'));
  writeFileSync(`${dir}/${fam}-${sd}.png`, new Resvg(sc.svg, { fitTo: { mode: 'width', value: Number(widthS) } }).render().asPng());
  console.log(rep.id, 'rubans', P.ribbons.length, 'accessoires', P.accessories?.length ?? 0);
}
