import { mkdirSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { compileScene, generateRandomFace, type SceneInput } from '../../src';
import { faceLandmarks } from '../../src/face';
import { FaceParams } from '../../src/schema';
import { ensureGenerated, type GenFamily } from '../../src/hair-grammar/puff/generated';
import { fitYaw } from '../../src/hair-grammar/repr';
import type { RibbonProfile } from '../../src/hair-grammar/ribbon';

/**
 * Rendu de têtes complètes pour la passe 31 (itération visuelle et artefacts) : une tête chauve de référence ou une famille générée, visage / couleur au choix.
 * Usage : npx tsx scripts/hair-grammar/render-pass31.ts <dossier> <famille|bald> <graines : 1,2,3> [visage=321] [couleur=#2a1d18] [largeur=860]
 * Les PNG sont écrits `<dossier>/<famille>-<graine>.png` ; l'assemblage en planche est fait par scripts/hair-grammar/artefacts-pass31.py.
 */
const [dir, family, seedArg, faceArg, colorArg, widthArg] = process.argv.slice(2);
if (!dir || !family || !seedArg) throw new Error('usage : render-pass31.ts <dossier> <famille|bald> <graines> [visage] [couleur] [largeur]');
mkdirSync(dir, { recursive: true });
const faceSeed = Number(faceArg ?? 321); const color = colorArg ?? '#2a1d18'; const width = Number(widthArg ?? 860);

export function shot(fam: string, seed: number, face: number, col: string, w: number): Buffer {
  const f = generateRandomFace(face, { id: 'h', transform: { x: 430, y: 470, scale: 0.62 }, hair: { style: 'bald', color: col, seed: 4 } } as never);
  const host = f.objects[0] as unknown as { face: Record<string, unknown>; width: number; height: number };
  if (fam !== 'bald') {
    const rep = ensureGenerated(fam as GenFamily, seed); const P = rep.faithful as RibbonProfile;
    const lm = faceLandmarks(FaceParams.parse(host.face), host.width, host.height); const fit = fitYaw(P, rep.anchor, lm);
    host.face = { ...host.face, headPose: { yawDeg: fit.yawDeg }, hair: { ...(host.face.hair as object), reference: { id: rep.id, layers: 'ribbons' } } };
  }
  const sc = compileScene({ width: 860, height: 1100, background: '#efece6', objects: f.objects } as SceneInput); if (!sc.ok) throw new Error(sc.issues.join('\n'));
  return new Resvg(sc.svg, { fitTo: { mode: 'width', value: w } }).render().asPng() as Buffer;
}
if (process.argv[1]?.endsWith('render-pass31.ts')) {
  for (const s of seedArg.split(',').map(Number)) { writeFileSync(`${dir}/${family}-${s}.png`, shot(family, s, faceSeed, color, width)); }
  console.log('ok', family, seedArg);
}
