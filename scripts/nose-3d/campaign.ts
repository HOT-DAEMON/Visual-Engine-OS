import { writeFileSync, mkdirSync } from 'node:fs';
import { generateRandomFace, type RandomFaceOptions } from '../../src';
import { head3dSubject } from '../../src/render/head-3d';
import { Head3dSpec } from '../../src/schema/head-3d';
import { SceneSpec } from '../../src/schema/scene';
import { nose3dAnatomy, nose3dGeometry, nose3dStyle, noseOverflow } from '../../src/head-turntable/verify-nose3d';
import { cachedRenderer } from '../../src/head-turntable/verify';
import { engineAnatomy, engineGeometry } from '../../src/head-turntable/verify-engines';
import type { Check } from '../../src/head-turntable';

/**
 * CAMPAGNE DU NEZ 3D PAR RÉGIONS (docs/NOSE-3D-REGIONS.md) : têtes complètes `head_3d` de graines composées par `variety`, contrôles du nez 3D (géométrie, anatomie : purs ; style : rendu de face 360 px)
 * et contrôles moteurs existants. Usage : `npx tsx scripts/nose-3d/campaign.ts <amplitude> <première graine> <nombre> [style 0|1] [sortie.json]`. Reproductible (graines explicites).
 */
const [amp = 'wide', s0 = '0', n = '50', style = '1', out] = process.argv.slice(2);
const opt = (): RandomFaceOptions => ({ id: 'f', variety: amp as never, hair: { style: 'bald' } as never });
const stats = new Map<string, { n: number; fail: number; min: number; max: number; kind: string; failSeeds: number[] }>();
const add = (c: Check, seed: number): void => { const e = stats.get(c.id) ?? { n: 0, fail: 0, min: Infinity, max: -Infinity, kind: c.kind, failSeeds: [] }; e.n++; e.min = Math.min(e.min, c.value); e.max = Math.max(e.max, c.value); if (!c.ok) { e.fail++; if (e.failSeeds.length < 12) e.failSeeds.push(seed); } stats.set(c.id, e); };
const t0 = Date.now(); let regions = 0;
for (let seed = +s0; seed < +s0 + +n; seed++) {
  const F = generateRandomFace(seed, opt());
  const host = SceneSpec.parse({ width: 100, height: 100, objects: F.objects } as never).objects.find((x: { id: string }) => x.id === 'f') as never;
  const { spec } = head3dSubject(host, Head3dSpec.parse({ kind: 'head_3d', id: 'h', host: 'f' }));
  if (!spec.nose.regions) continue; regions++;
  const checks = [...nose3dGeometry(spec), ...nose3dAnatomy(spec), ...engineGeometry(spec).filter((c) => c.id.startsWith('eng.nose')), ...engineAnatomy(spec).filter((c) => c.id.startsWith('eng.nose')), ...(style === '1' ? nose3dStyle(spec, cachedRenderer(spec, 360)) : [])];
  for (const c of checks) add(c, seed);
  add({ layer: 'geometry', id: 'measure.overflow45', label: '', value: noseOverflow(spec, 45), min: 0, max: 1, ok: true, kind: 'info' }, seed);
}
const rep = { amplitude: amp, seeds: [+s0, +s0 + +n - 1], regions, ms: Date.now() - t0, checks: Object.fromEntries([...stats].map(([k, v]) => [k, { ...v, min: +v.min.toFixed(4), max: +v.max.toFixed(4) }])) };
if (out) { mkdirSync(out.replace(/\/[^/]+$/, ''), { recursive: true }); writeFileSync(out, JSON.stringify(rep, null, 1)); }
for (const [k, v] of stats) console.log(k.padEnd(34), v.kind.padEnd(4), `échecs ${v.fail}/${v.n}`, `[${v.min.toFixed(4)} ; ${v.max.toFixed(4)}]`, v.failSeeds.length ? `graines ${v.failSeeds.join(',')}` : '');
console.log('têtes', regions, 'durée', Date.now() - t0, 'ms');
