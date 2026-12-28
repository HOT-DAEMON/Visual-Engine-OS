import { mkdirSync, writeFileSync } from 'node:fs';
import { mulberry32 } from '../src/core/prng';
import { compileScene } from '../src';
import { openingGeometry } from '../src/geometry/eye';
import { irisCenter, irisRadii } from '../src/render/eye/helpers';
import { resolveEye } from '../src/render/eye/eye';
import { EyeSpec } from '../src/schema';
import { applyIrisPreset } from '../src/generation/eye-gallery-ext2';
import { IRIS_REGISTRY } from '../src/generation/eye-iris-registry';
import { rasterPng } from './lib/raster';

/**
 * RENDU ISOLÉ de chaque famille d'iris du registre (iris entièrement visible) + ellipse de l'iris en pixels, pour la mesure de fidélité
 * contre la référence : `tsx scripts/eye-iris-fidelity.ts [dossier] [famille…]` puis `python3 scripts/eye-refs/iris_polar.py compare <dossier>`.
 */
type Obj = Record<string, unknown>;
const W = 520, H = 500;
export const isolatedEye = (id: string, seed = 7): Obj => {
  const e = IRIS_REGISTRY.find((x) => x.id === id)!;
  const base = { kind: 'eye', id: 'f', seed, finish: 'shaded', eyebrow: null, shape: { width: 440, height: 420, style: 'round' }, iris: { radius: 0.4 }, sclera: { base: { type: 'solid', color: '#f4f1ec' } }, lids: { wing: 0, liner: null }, lashes: { upper: { count: 0 }, lower: { count: 0 } } };
  const eye = applyIrisPreset(base as never, e.build(mulberry32(seed ^ 0x2545f491)), 'almond', false) as Obj;
  return { ...eye, iris: { ...(eye.iris as Obj), radius: 0.4 } };
};

export function renderIsolated(input: Obj): { png: Buffer; ellipse: { cx: number; cy: number; rx: number; ry: number } } {
  const eye = resolveEye(EyeSpec.parse(input));
  const g = openingGeometry(eye.shape, eye.canthi);
  const c = irisCenter(eye, g), { rx, ry } = irisRadii(eye);
  const r = compileScene({ width: W, height: H, background: '#ffffff', objects: [{ ...input, transform: { x: W / 2, y: H / 2 } }] } as never);
  if (!r.ok) throw new Error(r.issues.join('\n'));
  return { png: rasterPng(r.svg, { fitWidth: W }), ellipse: { cx: c.x + W / 2, cy: c.y + H / 2, rx, ry } };
}

if ((process.argv[1] ?? '').endsWith('eye-iris-fidelity.ts')) {
  const out = process.argv[2] ?? '.cache/iris-fidelity';
  const only = new Set(process.argv.slice(3));
  mkdirSync(out, { recursive: true });
  const meta: Obj[] = [];
  for (const e of IRIS_REGISTRY) {
    if (only.size && !only.has(e.id)) continue;
    const t = Date.now();
    const { png, ellipse } = renderIsolated(isolatedEye(e.id));
    writeFileSync(`${out}/${e.id}.png`, png);
    meta.push({ id: e.id, ref: e.ref, ...ellipse, ms: Date.now() - t });
  }
  writeFileSync(`${out}/meta.json`, JSON.stringify(meta, null, 1));
  console.log(meta.length, 'iris rendus dans', out);
}
