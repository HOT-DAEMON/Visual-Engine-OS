/** Artefacts de la passe 41 : tout se régénère par `npx tsx scripts/artefacts-eyes-pass41.ts [dossier]` (les comparaisons réf./moteur : `python3 scripts/eye-refs/compare_pass41.py [dossier]`). */
import { mkdirSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { compileScene, generateRandomFace } from '../src';
import { mulberry32 } from '../src/core/prng';
import { caruncleOf, openingGeometry, openingPolygon, plicaOf } from '../src/geometry/eye';
import { caruncleBodyOf, caruncleTipX } from '../src/geometry/eye/caruncle-body';
import { applyIrisPreset, extra2Recipes, generateExtra2Eye } from '../src/generation/eye-gallery-ext2';
import { photoIrisFamily2 } from '../src/generation/eye-iris-families-photo2';
import { EyeSpec } from '../src/schema';
import { verifyEye } from '../src/verify/eye';
import { atomMetrics, renderEyePng } from './lib/eye-iris-atoms';
import { makeKit } from './lib/artefacts-kit';

const OUT = process.argv[2] ?? 'artefacts/eyes-pass41'; mkdirSync(OUT, { recursive: true }); const kit = makeKit(OUT);
const idx = extra2Recipes().findIndex((r) => r.style === 'almond' && r.irisFamily === null);
const STYLES = ['almond', 'round', 'sharp', 'drooping', 'chibi', 'angular', 'compressed', 'rounded_rect', 'triangle', 'circle', 'diamond', 'diamond_v2'];
const eyeOf = (fam: 'ice-star' | 'fire-halo', patch?: (e: any) => void): any => {
  const e: any = generateExtra2Eye(idx); e.shape = { ...(e.shape ?? {}), style: 'almond' }; e.microdetail = null; e.eyebrow = null; delete e.transform;
  const f: any = applyIrisPreset(e, photoIrisFamily2(fam, mulberry32(5)), 'almond', false); f.lashes = { upper: { count: 0 }, lower: { count: 0 } }; patch?.(f); return f;
};
const report: Record<string, unknown> = {};

// 1. rendus iris (même rendu que la comparaison : lashes 0, K = 3,2) + SVG
const meta: Record<string, unknown> = {};
for (const [n, fam, patch] of [['ice-10b', 'ice-star', undefined], ['fire-10a', 'fire-halo', undefined], ['ice-10b-passe40', 'ice-star', (e: any) => { const c = e.iris.detail.constellation; c.size = 0.19; c.radial = 2.2; c.glow = 0.9; c.spokes = 0.7; c.petals = 0.25; }]] as const) {
  const f = eyeOf(fam, patch as never); const m = renderEyePng(f, 3.2); writeFileSync(`${OUT}/${n}.png`, m.png); meta[n] = { cx: m.cx, cy: m.cy, rx: m.rx, ry: m.ry };
  report[`etoiles-seules-${n}`] = atomMetrics(f).starExtents;
}
writeFileSync(`${OUT}/iris-ellipses.json`, JSON.stringify(meta, null, 1));

// 2. plica : écart au bout libre de la caroncule, ancrage historique (gris) et passe 41 (rouge), 12 enveloppes
const gaps: Record<string, { avant: number; apres: number }> = {};
const cells = STYLES.map((style) => {
  const e: any = EyeSpec.parse({ kind: 'eye', id: 'e', shape: { style }, canthi: { inner: { caruncle: 0.6, plica: { amount: 0.6, curvature: 0.5, reach: 0.6 } } } });
  const g = openingGeometry(e.shape, e.canthi); const poly = openingPolygon(g); const car = caruncleOf(g, 0.6)!; const tip = caruncleTipX(g, car, poly, car)!; const spec = e.canthi.inner.plica;
  const old = plicaOf(g, spec, 0.6)!; const now = plicaOf(g, spec, 0.6, undefined, 0, tip, poly)!; const mid = (p: any): number => p.outline[p.outline.length - 5].x;
  gaps[style] = { avant: +(Math.abs(mid(old) - tip) / g.w).toFixed(4), apres: +(Math.abs(mid(now) - tip) / g.w).toFixed(4) };
  const b = caruncleBodyOf(g, car, poly, car); const s = 1500 / g.w; const cxv = tip * s;   // cadrage serré sur le canthus interne : 340 × 260 px = 0,23 × 0,17 de la largeur de l'œil
  const d = (pts: { x: number; y: number }[]): string => pts.map((p, i) => `${i ? 'L' : 'M'}${(p.x * s).toFixed(1)},${(p.y * s).toFixed(1)}`).join(' ') + ' Z';
  const ell = `<ellipse cx="${(((b.x0 + b.dir * b.length / 2)) * s).toFixed(1)}" cy="${(b.cy * s).toFixed(1)}" rx="${(b.length / 2 * s).toFixed(1)}" ry="${(b.ry * s).toFixed(1)}" fill="#e8a09a" fill-opacity=".8" stroke="#b86"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="340" height="260" viewBox="${(cxv - 170).toFixed(1)} ${(b.cy * s - 130).toFixed(1)} 340 260"><rect x="-4000" y="-4000" width="8000" height="8000" fill="#f4ede6"/><path d="${d(poly)}" fill="#fff" stroke="#333" stroke-width="2"/>${ell}<path d="${d(old.outline)}" fill="#8886" stroke="#555" stroke-width="1.5"/><path d="${d(now.outline)}" fill="#d33a" stroke="#a00" stroke-width="1.5"/><line x1="${cxv.toFixed(1)}" y1="${(b.cy * s - 70).toFixed(1)}" x2="${cxv.toFixed(1)}" y2="${(b.cy * s + 70).toFixed(1)}" stroke="#06c" stroke-width="1.5"/></svg>`;
  return { svg, label: `${style} ${(gaps[style]!.avant * 100).toFixed(1)}% → ${(gaps[style]!.apres * 100).toFixed(1)}%` };
});
kit.sheet('plica-avant-apres-12-enveloppes.png', cells as never, 340, 260, 4);
report['plica-ecart-au-bout-libre-en-largeur'] = gaps;

// 3. têtes entières + contrôles G/A/S
for (const seed of [12, 41]) {
  const g: any = generateRandomFace(seed, { id: 'f0', transform: { x: 400, y: 420, scale: 1 }, eyeSource: 'extended4', eyeFinish: 'shaded', eyeLidDetail: 'auto' } as never);
  const r: any = compileScene({ width: 800, height: 800, background: '#f4ede6', objects: g.objects } as never);
  writeFileSync(`${OUT}/tete-${seed}.png`, new Resvg(r.svg, { fitTo: { mode: 'width', value: 1600 } }).render().asPng());
  const eyes = g.objects.filter((o: any) => o.kind === 'eye');
  report[`tete-${seed}`] = eyes.map((e: any) => verifyEye(EyeSpec.parse(e)).checks.filter((c) => /plica|caruncle|constellation|lower-crease|fold-stack/.test(c.id)).map((c) => ({ id: c.id, layer: c.layer, ok: c.ok, value: +c.value.toFixed(4) })));
}
// 4. contrôles de la constellation ice-star (recette calée) et de la taille de la passe 40
for (const [n, p] of [['ice-star', undefined], ['passe40', (e: any) => { e.iris.detail.constellation.size = 0.19; e.iris.detail.constellation.radial = 2.2; }]] as const) {
  report[`verifyEye-constellation-${n}`] = verifyEye(EyeSpec.parse({ kind: 'eye', id: 'e', ...eyeOf('ice-star', p as never) })).checks.filter((c) => /constellation/.test(c.id)).map((c) => ({ id: c.id, layer: c.layer, ok: c.ok, value: +c.value.toFixed(3), limit: c.limit }));
}
writeFileSync(`${OUT}/verification-g-a-s.json`, JSON.stringify(report, null, 1));
console.log('ok', OUT);
