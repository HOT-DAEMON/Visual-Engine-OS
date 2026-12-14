import { mkdirSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { compileScene, generateRandomFace, type SceneInput } from '../../src';
import { faceLandmarks } from '../../src/face';
import { FaceParams } from '../../src/schema';
import { generatedRepresentation, type GenFamily } from '../../src/hair-grammar/puff/generated';
import { fitYaw, registerRepresentation } from '../../src/hair-grammar/repr';
import type { RibbonProfile } from '../../src/hair-grammar/ribbon';

/**
 * Rendu de têtes complètes pour la passe 33 (familles `wavybob`, `wavylong`, et les précédentes). Comme render-pass32.ts, sans le mode `legacy`, avec une ROTATION imposée (`yaw` en °, défaut : celui que choisit `fitYaw`) :
 * c'est le test « rotation de la tête » de la passe 33 (docs/HAIR-PASS33-REMAINING.md).
 * Usage : npx tsx scripts/hair-grammar/render-pass33.ts <dossier> <famille> <graines : 1,2,3> [visage=321] [couleur=#2a1d18] [largeur=860] [yaw]
 */
const [dir, family, seedArg, faceArg, colorArg, widthArg, yawArg] = process.argv.slice(2);
if (!dir || !family || !seedArg) throw new Error('usage : render-pass33.ts <dossier> <famille> <graines> [visage] [couleur] [largeur] [yaw]');
mkdirSync(dir, { recursive: true });
const faceSeed = Number(faceArg ?? 321); const color = colorArg ?? '#2a1d18'; const width = Number(widthArg ?? 860); const yaw = yawArg === undefined ? null : Number(yawArg);
export function shot(fam: GenFamily, seed: number): Buffer {
  const f = generateRandomFace(faceSeed, { id: 'h', transform: { x: 430, y: 470, scale: 0.62 }, hair: { style: 'bald', color, seed: 4 } } as never);
  const host = f.objects[0] as unknown as { face: Record<string, unknown>; width: number; height: number };
  const rep = generatedRepresentation(fam, seed); registerRepresentation(rep); const P = rep.faithful as RibbonProfile; const lm = faceLandmarks(FaceParams.parse(host.face), host.width, host.height); const fit = fitYaw(P, rep.anchor, lm);
  host.face = { ...host.face, headPose: { yawDeg: yaw ?? fit.yawDeg }, hair: { ...(host.face.hair as object), reference: { id: rep.id, layers: 'ribbons' } } };
  const sc = compileScene({ width: 860, height: 1100, background: '#efece6', objects: f.objects } as SceneInput); if (!sc.ok) throw new Error(sc.issues.join('\n'));
  return new Resvg(sc.svg, { fitTo: { mode: 'width', value: width } }).render().asPng() as Buffer;
}
for (const s of seedArg.split(',').map(Number)) writeFileSync(`${dir}/${family}-${s}${yaw === null ? '' : `-yaw${yaw}`}.png`, shot(family as GenFamily, s));
console.log('ok', family, seedArg, yaw === null ? '' : `yaw ${yaw}`);
