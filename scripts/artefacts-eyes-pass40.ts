/** Artefacts de la passe 40 : tout se régénère par `npx tsx scripts/artefacts-eyes-pass40.ts [dossier]`. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { compileScene, expandScene, generateRandomFace, SceneSpec } from '../src';
import { mulberry32 } from '../src/core/prng';
import { openingGeometry } from '../src/geometry/eye';
import { applyIrisPreset, extra2Recipes, generateExtra2Eye } from '../src/generation/eye-gallery-ext2';
import { photoIrisFamily2 } from '../src/generation/eye-iris-families-photo2';
import { EyeSpec } from '../src/schema';
import { verifyEye } from '../src/verify/eye';
import { makeKit } from './lib/artefacts-kit';

const OUT = process.argv[2] ?? 'artefacts/eyes-pass40'; mkdirSync(OUT, { recursive: true }); const kit = makeKit(OUT);
const idx = extra2Recipes().findIndex((r) => r.style === 'almond' && r.irisFamily === null);
const STYLES = ['almond', 'round', 'sharp', 'drooping', 'chibi', 'angular', 'compressed', 'rounded_rect', 'triangle', 'circle', 'diamond', 'diamond_v2'];
type Fam = 'emerald-facets' | 'ice-star';
const eyeOf = (style: string, fam: Fam, noLash = false): any => {
  const e: any = generateExtra2Eye(idx); e.shape = { ...(e.shape ?? {}), style }; e.microdetail = null; e.eyebrow = null; delete e.transform;
  const f: any = applyIrisPreset(e, photoIrisFamily2(fam, mulberry32(5)), style, false); if (noLash) f.lashes = { upper: { count: 0 }, lower: { count: 0 } }; return f;
};
const svgOf = (e: any, px: number, W: number, H: number): string => {
  const p: any = EyeSpec.parse({ kind: 'eye', ...e, id: 'e' }); const k = px / openingGeometry(p.shape, p.canthi).w;
  const r: any = compileScene({ width: W, height: H, background: '#eec9ad', objects: [{ kind: 'eye', ...e, id: 'e', transform: { x: W / 2, y: H / 2, scale: k } }] } as never);
  if (!r.ok) throw new Error(JSON.stringify(r.issues)); return r.svg as string;
};
for (const [n, fam] of [['emerald-07', 'emerald-facets'], ['ice-10b', 'ice-star']] as const) {
  const svg = svgOf(eyeOf('almond', fam), 520, 700, 520); writeFileSync(`${OUT}/${n}.svg`, svg); writeFileSync(`${OUT}/${n}.png`, new Resvg(svg).render().asPng());
  kit.sheet(`enveloppes-${n}.png`, STYLES.map((s) => ({ svg: svgOf(eyeOf(s, fam, true), 260, 340, 260), label: s })) as any, 340, 260, 4);
}
const report: Record<string, unknown> = {};
for (const seed of [12, 41]) {
  const g: any = generateRandomFace(seed, { id: 'f0', transform: { x: 400, y: 420, scale: 1 }, eyeSource: 'extended4', eyeFinish: 'shaded', eyeLidDetail: 'auto' } as never);
  const r: any = compileScene({ width: 800, height: 800, background: '#f4ede6', objects: g.objects } as never);
  writeFileSync(`${OUT}/tete-${seed}.png`, new Resvg(r.svg, { fitTo: { mode: 'width', value: 1600 } }).render().asPng());
  const ex: any = expandScene(SceneSpec.parse({ width: 800, height: 800, background: '#f4ede6', objects: g.objects })); void ex;
  const eyes = g.objects.filter((o: any) => o.kind === 'eye'); report[`tete-${seed}`] = eyes.map((e: any) => verifyEye(EyeSpec.parse(e)).checks.filter((c) => /caruncle|lower-crease|fold-stack/.test(c.id)).map((c) => ({ id: c.id, layer: c.layer, ok: c.ok, value: c.value })));
}
writeFileSync(`${OUT}/verification-g-a-s.json`, JSON.stringify(report, null, 1));
console.log('ok', OUT);
