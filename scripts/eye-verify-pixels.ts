import { writeFileSync } from 'node:fs';
import { generateRandomFace } from '../src';
import { IRIS_REGISTRY } from '../src/generation/eye-iris-registry';
import { verifyEyePixels } from '../src/verify/eye-pixels';
import { isolatedEye } from './eye-iris-fidelity';
import { resvgRaster } from './lib/resvg-raster';

/** Vérification sur PIXELS de toutes les familles d'iris et de 24 visages : `tsx scripts/eye-verify-pixels.ts [rapport.json]`. */
const agg: Record<string, { n: number; fail: number; who: string[] }> = {};
const add = (name: string, eye: unknown): void => {
  for (const c of verifyEyePixels(eye, resvgRaster)) {
    const a = (agg[`${c.layer}:${c.id}:${c.severity}`] ??= { n: 0, fail: 0, who: [] });
    a.n++;
    if (!c.ok) { a.fail++; a.who.push(`${name}=${c.value.toFixed(3)}`); }
  }
};
for (const e of IRIS_REGISTRY) add(e.id, isolatedEye(e.id));
for (let s = 1; s <= 24; s++) add(`visage${s}`, (generateRandomFace(s, { id: 'f', transform: { x: 320, y: 420, scale: 1 } } as never).objects as { kind: string }[]).find((o) => o.kind === 'eye'));
for (const [k, v] of Object.entries(agg)) console.log(k, v.n, 'échecs', v.fail, v.who.join(' '));
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify(agg, null, 1));
