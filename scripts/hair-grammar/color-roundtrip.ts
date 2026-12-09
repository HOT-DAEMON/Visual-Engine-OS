import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import { compileScene, generateRandomFace, type SceneInput } from '../../src';
import { faceLandmarks } from '../../src/face';
import { FaceParams } from '../../src/schema';
import { ensureGenerated, type GenFamily } from '../../src/hair-grammar/puff/generated';
import { fitYaw } from '../../src/hair-grammar/repr';
import { skullFieldOf } from '../../src/hair-grammar/repr/restitute';
import { hairAppearance } from '../../src/render/face/hair-look';
import type { RibbonProfile } from '../../src/hair-grammar/ribbon';

/**
 * BOUCLE FERMÉE de la couleur (docs/HAIR-COLOR-RENDER.md) : plan de couleur → RENDU du moteur principal → MÊME mesure que sur les références (`measure-color.py`) → comparaison tranche par tranche.
 * Critère = TRAJECTOIRE racine → pointe (monotone, course de clarté 0,5-1,4 × le plan, teinte dans le même sens sur ≥ 40 % de la course du plan quand les deux extrémités sont chromatiques, racine à ≤ 0,12 en L ; la POINTE est mesurée plus sombre que la rampe — la surface ombrée mesurée au percentile 35-70 est dominée par l'encre — et ce décalage est rapporté, pas jugé), pas l'égalité des valeurs : l'ombre, l'encre et le relèvement des sombres décalent clarté et teinte de toute surface.
 * Essai d'un témoin À PLAT par tranche (couleur = rampe à cette position) : écarté, il est faux — sur une couleur claire le moteur à plat rend l'encre ROUGE (or #d49e52 → masse #92392a), alors que le dégradé reste doré ; voir docs/HAIR-COLOR-RENDER.md.
 * Le masque des cheveux = différence entre le rendu avec la coiffure et le même visage chauve (pixel à pixel, seuil 10/255 sur un canal) : aucune segmentation à deviner. Repères du visage = ceux du moteur, projetés dans la scène.
 * Usage : npx tsx scripts/hair-grammar/color-roundtrip.ts <dossier> <famille> <graine> <racine> <pointe|-> [portée=0.9] [graine-visage=321] [id=rt]
 * Sortie : <dossier>/<id>*.png, <id>*-measure.json, <id>-report.json ; code de sortie 1 si l'écart dépasse la tolérance (critères de trajectoire ci-dessus).
 */
const [dir, fam = 'puff', seedS = '4', root = '#5a2e1c', tip = '#e0a24a', reachS = '0.9', faceS = '321', id = 'rt'] = process.argv.slice(2);
if (!dir) throw new Error('usage : color-roundtrip.ts <dossier> <famille> <graine> <racine> <pointe|-> [portée] [graine-visage] [id]');
const D = dir; mkdirSync(D, { recursive: true });
const W = 860; const H = 1100; const T = { x: 430, y: 470, scale: 0.62 };
const rep = ensureGenerated(fam as GenFamily, Number(seedS)); const P = rep.faithful as RibbonProfile;
const mkFace = (hair: object): { host: { face: Record<string, unknown>; width: number; height: number }; objects: unknown[] } => {
  const f = generateRandomFace(Number(faceS), { id: 'h', transform: T, hair: { style: 'bald', color: root, seed: 4 } } as never);
  const host = f.objects[0] as unknown as { face: Record<string, unknown>; width: number; height: number }; host.face = { ...host.face, hair: { ...(host.face.hair as object), ...hair } }; return { host, objects: f.objects };
};
const render = (objects: unknown[]): Buffer => { const sc = compileScene({ width: W, height: H, background: '#efece6', objects } as SceneInput); if (!sc.ok) throw new Error(sc.issues.join('\n')); return new Resvg(sc.svg, { fitTo: { mode: 'width', value: W } }).render().asPng() as Buffer; };

const bald = mkFace({}); writeFileSync(join(D, `${id}-bald.png`), render(bald.objects));
const X = (v: number): number => T.x + T.scale * v; const Y = (v: number): number => T.y + T.scale * v;
interface Stop { offset: number; L?: number; C?: number; h?: number; hex?: string }
/** Rend la coiffure (couleur + options), la mesure comme une référence, rend les tranches racine → pointe. */
function run(rid: string, color: string, opts: object): { stops: Stop[]; d98: number; state: string; reason?: string; ra: ReturnType<typeof hairAppearance> } {
  const g = mkFace({ color, ...opts }); const lm = faceLandmarks(FaceParams.parse(g.host.face), g.host.width, g.host.height); const fit = fitYaw(P, rep.anchor, lm);
  g.host.face = { ...g.host.face, headPose: { yawDeg: fit.yawDeg }, hair: { ...(g.host.face.hair as object), reference: { id: rep.id, layers: 'ribbons' } } };
  writeFileSync(join(D, `${rid}.png`), render(g.objects));
  const cfg = { refs: [{ id: rid, style: 'render3d', image: join(D, `${rid}.png`), maskDiff: join(D, `${id}-bald.png`), eye: [X(lm.orbit.right.cx), Y(lm.orbit.right.cy)], far: [X(lm.orbit.left.cx), Y(lm.orbit.left.cy)], chin: Y(lm.chinY), pose: 'frontal', topology: 'free', note: `boucle fermée ${rep.id}` }] };
  writeFileSync(join(D, `${rid}-cfg.json`), JSON.stringify(cfg));
  execFileSync('python3', ['scripts/hair-grammar/measure-color.py', '--cfg', join(D, `${rid}-cfg.json`), '--out', join(D, `${rid}-measure.json`), '--qa', D], { stdio: ['ignore', 'ignore', 'inherit'] });
  const M = JSON.parse(readFileSync(join(D, `${rid}-measure.json`), 'utf8'))[rid].rootTip;
  return { stops: M.stops ?? [], d98: M.d98 ?? NaN, state: M.state, reason: M.reason, ra: hairAppearance(g.host.face.hair as never) };
}
const F = skullFieldOf(P);
const grad = run(id, root, tip !== '-' ? { look: { tipColor: tip, tipReach: Number(reachS) } } : {});
const report: Record<string, unknown> = { id, family: rep.id, root, tip, reach: Number(reachS), skull: F ? { d98Profile: +F.d98.toFixed(3), d98Measured: +grad.d98.toFixed(3) } : null };
const lab = (hex: string): number[] => { const l = [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }) as [number, number, number];
  const m = [0.4122214708 * l[0] + 0.5363325363 * l[1] + 0.0514459929 * l[2], 0.2119034982 * l[0] + 0.6806995451 * l[1] + 0.1073969566 * l[2], 0.0883024619 * l[0] + 0.2817188376 * l[1] + 0.6299787005 * l[2]].map(Math.cbrt) as [number, number, number];
  return [0.2104542553 * m[0] + 0.793617785 * m[1] - 0.0040720468 * m[2], 1.9779984951 * m[0] - 2.428592205 * m[1] + 0.4505937099 * m[2], 0.0259040371 * m[0] + 0.7827717662 * m[1] - 0.8086757660 * m[2]] as number[]; };
const lch = (hex: string): { L: number; C: number; h: number } => { const [L, a, b] = lab(hex) as [number, number, number]; return { L, C: Math.hypot(a, b), h: (Math.atan2(b, a) * 180) / Math.PI }; };
const wrap = (d: number): number => ((d + 540) % 360) - 180;
if (grad.state !== 'derived') { report.state = 'unknown'; report.reason = grad.reason; } else {
  const ok = grad.stops.filter((s) => s.hex) as Required<Stop>[];
  const plan = ok.map((s) => lch(grad.ra.ramp(s.offset)));
  const rows = ok.map((s, k) => ({ offset: s.offset, ramp: grad.ra.ramp(s.offset), measured: s.hex, dL: +(s.L - plan[k]!.L).toFixed(3), dC: +(s.C - plan[k]!.C).toFixed(3), dHue: +wrap(s.h - plan[k]!.h).toFixed(1) }));
  const first = ok[0]!; const last = ok[ok.length - 1]!; const pf = plan[0]!; const pl = plan[plan.length - 1]!;
  const travel = { measuredL: +(last.L - first.L).toFixed(3), planL: +(pl.L - pf.L).toFixed(3), measuredHue: +wrap(last.h - first.h).toFixed(1), planHue: +wrap(pl.h - pf.h).toFixed(1) };
  // Critères de TRAJECTOIRE (et non d'égalité de valeur : l'ombre, l'encre et le relèvement des sombres décalent la teinte et la clarté de toute surface, à plat comme en dégradé ; sur une couleur claire à plat l'encre est même rouge, cf. docs/HAIR-COLOR-RENDER.md) :
  const monotone = ok.every((s, k) => k === 0 || (s.L - ok[k - 1]!.L) * Math.sign(travel.planL || 1) >= -0.02);
  const lRatio = travel.planL === 0 ? 1 : travel.measuredL / travel.planL;
  const hueChecked = Math.min(first.C, pf.C) >= 0.05 && Math.abs(travel.planHue) >= 8;   // teinte d'un gris (chroma < 0,05 : racine très sombre, relevée vers le bleu par `darkLift`) : non lue
  const hueOk = !hueChecked || (Math.sign(travel.measuredHue) === Math.sign(travel.planHue) && Math.abs(travel.measuredHue) >= 0.4 * Math.abs(travel.planHue));
  const endpoints = { rootDL: rows[0]!.dL, tipDL: rows[rows.length - 1]!.dL };
  report.rows = rows; report.travel = travel; report.criteria = { monotone, lightnessTravel: { ratio: +lRatio.toFixed(2), min: 0.5, max: 1.4 }, hueTravelSameSignAtLeast40pct: hueOk, hueChecked, rootWithin: 0.12, endpoints, note: 'tipDL < 0 attendu : la surface ombrée (encre dominante) mesurée au percentile 35-70 est plus sombre que la rampe de base, d autant plus que la base est claire' };
  report.pass = ok.length >= 4 && monotone && lRatio >= 0.5 && lRatio <= 1.4 && hueOk && Math.abs(endpoints.rootDL) <= 0.12;
}
writeFileSync(join(D, `${id}-report.json`), JSON.stringify(report, null, 1)); console.log(JSON.stringify(report));
if (report.pass === false) process.exit(1);
