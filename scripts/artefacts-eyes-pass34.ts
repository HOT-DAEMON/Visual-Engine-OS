/** Passe 34 — artefacts : canthi mesurés de prism-star (angle externe) et fire-halo (caroncule), avant (sans mesure) / après ; têtes entières. Planches : scripts/py/compose_pass34.py. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { compileScene, generateRandomFace } from '../src';
import { canthusAngleDeg, openingGeometry } from '../src/geometry/eye';
import { extra2Recipes, generateExtra2Eye, applyIrisPreset } from '../src/generation/eye-gallery-ext2';
import { photoIrisFamily2 } from '../src/generation/eye-iris-families-photo2';
import { mulberry32 } from '../src/core/prng';
import { EyeSpec } from '../src/schema';

const OUT = 'artefacts/eyes-pass34/raw'; mkdirSync(OUT, { recursive: true });
const scene = (e: any, w = 360, h = 240): string => { const p: any = EyeSpec.parse({ kind: 'eye', ...e, id: 'e' }); const k = 240 / openingGeometry(p.shape, p.canthi).w;
  return (compileScene({ width: w, height: h, background: '#eec9ad', objects: [{ kind: 'eye', ...e, id: 'e', transform: { x: w / 2, y: h / 2, scale: k } }] } as never) as any).svg; };
const png = (svg: string, z: number, name: string): void => writeFileSync(`${OUT}/${name}.png`, new Resvg(svg, { fitTo: { mode: 'zoom', value: z } }).render().asPng());
const idx = (style: string): number => { const i = extra2Recipes().findIndex((r) => r.style === style && r.irisFamily === null); return i >= 0 ? i : extra2Recipes().findIndex((r) => r.style === 'almond' && r.irisFamily === null); };
const report: any = { angles: {} };
for (const [fam, styles] of [['prism-star', ['almond', 'sharp', 'drooping']], ['fire-halo', ['almond']]] as const) for (const style of styles) {
  const base: any = generateExtra2Eye(idx(style)); delete base.transform;
  const p = photoIrisFamily2(fam, mulberry32(5)); const after = applyIrisPreset(base, p, style, false); const before = applyIrisPreset(base, { ...p, canthus: undefined } as never, style, false);
  const ang = (e: any, s: 'inner' | 'outer'): number => { const q: any = EyeSpec.parse({ kind: 'eye', id: 'x', shape: e.shape, canthi: e.canthi }); return +canthusAngleDeg(openingGeometry(q.shape, q.canthi), s).toFixed(1); };
  report.angles[`${fam}/${style}`] = { avant: { inner: ang(before, 'inner'), outer: ang(before, 'outer') }, apres: { inner: ang(after, 'inner'), outer: ang(after, 'outer') } };
  png(scene(before), 2, `${fam}-${style}-avant`); png(scene(after), 2, `${fam}-${style}-apres`);
}
for (const s of [7, 23]) { const g: any = generateRandomFace(s, { id: 'f0', transform: { x: 400, y: 400, scale: 1 }, eyeLidDetail: 'auto' } as never);
  png((compileScene({ width: 800, height: 800, background: '#f4ede6', objects: g.objects } as never) as any).svg, 1, `tete-${s}`); }
writeFileSync('artefacts/eyes-pass34/rapport.json', JSON.stringify(report, null, 1)); console.log(JSON.stringify(report));
