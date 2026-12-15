import { mkdirSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { compileScene, generateRandomFace, type SceneInput } from '../../src';
import { faceLandmarks } from '../../src/face';
import { FaceParams } from '../../src/schema';
import { generatedRepresentation, type GenFamily } from '../../src/hair-grammar/puff/generated';
import { fitYaw, registerRepresentation } from '../../src/hair-grammar/repr';
import type { RibbonProfile } from '../../src/hair-grammar/ribbon';

/**
 * Rendu de têtes complètes pour la passe 34 : ombre portée entre mèches (`cast`) et palette riche (`pal=rich`), avec ou sans — c'est la comparaison avant / après des artefacts.
 * Usage : npx tsx scripts/hair-grammar/render-pass34.ts <dossier> <famille> <graines : 1,2,3> <couleur> <largeur> [options]
 * options (clé=valeur, séparées par des virgules) : pal=engine|rich (défaut engine), tip=#rrggbb, reach=0-1 (portée du dégradé, 0,7), cast=0|1 (défaut 1 : 0 retire les ombres du profil), crop=x,y,w,h (cadrage en unités de scène 860 × 1100), name=suffixe.
 */
const [dir, family, seedArg, colorArg, widthArg, optArg] = process.argv.slice(2);
if (!dir || !family || !seedArg) throw new Error('usage : render-pass34.ts <dossier> <famille> <graines> <couleur> <largeur> [pal=rich,tip=#…,cast=0,crop=x,y,w,h,name=…]');
mkdirSync(dir, { recursive: true });
const opt: Record<string, string> = {}; for (const kv of (optArg ?? '').split(/,(?=[a-z]+=)/)) { const i = kv.indexOf('='); if (i > 0) opt[kv.slice(0, i)] = kv.slice(i + 1); }
const color = colorArg ?? '#2a1d18'; const width = Number(widthArg ?? 860); const tip = opt.tip; const crop = opt.crop?.split(',').map(Number);
function shot(fam: GenFamily, seed: number): Buffer {
  const f = generateRandomFace(321, { id: 'h', transform: { x: 430, y: 470, scale: 0.62 }, hair: { style: 'bald', color, seed: 4 } } as never);
  const host = f.objects[0] as unknown as { face: Record<string, unknown>; width: number; height: number };
  const rep0 = generatedRepresentation(fam, seed); const P0 = rep0.faithful as RibbonProfile;
  const noCast = opt.cast === '0'; const P = noCast ? { ...P0, accessories: (P0.accessories ?? []).filter((a) => !a.kind.endsWith('-cast')) } : P0;
  const rep = { ...rep0, id: `${rep0.id}:${noCast ? 'nc' : 'c'}`, faithful: P }; registerRepresentation(rep);
  const lm = faceLandmarks(FaceParams.parse(host.face), host.width, host.height); const fit = fitYaw(P, rep.anchor, lm);
  host.face = { ...host.face, headPose: { yawDeg: fit.yawDeg }, hair: { ...(host.face.hair as object), ...(tip ? { look: { tipColor: tip, tipReach: Number(opt.reach ?? 0.7) } } : {}), reference: { id: rep.id, layers: 'ribbons', ...(opt.pal === 'rich' ? { colors: 'rich' } : {}) } } };
  const sc = compileScene({ width: 860, height: 1100, background: '#efece6', objects: f.objects } as SceneInput); if (!sc.ok) throw new Error(sc.issues.join('\n'));
  const svg = crop ? sc.svg.replace(/viewBox="[^"]*"/, `viewBox="${crop.join(' ')}"`).replace(/ width="[^"]*" height="[^"]*"/, '') : sc.svg;
  return new Resvg(svg, { fitTo: { mode: 'width', value: width } }).render().asPng() as Buffer;
}
for (const s of seedArg.split(',').map(Number)) writeFileSync(`${dir}/${family}-${s}${opt.name ? `-${opt.name}` : ''}.png`, shot(family as GenFamily, s));
console.log('ok', family, seedArg, optArg ?? '');
