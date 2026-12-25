import { readFileSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { compileScene } from '../../src';
import { openingGeometry } from '../../src/geometry/eye';
import { TRACED_FAMILIES } from '../../src/geometry/eye/opening-families';
import { applyShapeFamily } from '../../src/generation/eye-shape-families51';
import { EyeSpec } from '../../src/schema';

/** Rend chaque famille tracée à l'échelle et à la position de SA référence (repères `norm-*.json` de l'extracteur) : `ink-only-*.png` (encre magenta) et `full-*.png`. */
const dir = process.argv[2] as string;
for (const f of TRACED_FAMILIES) {
  const m = JSON.parse(readFileSync(`${dir}/norm-${f}.json`, 'utf8')) as { pi: [number, number]; W: number; ymin: number; w: number; h: number };
  const side = m.W < 0 ? 'left' : 'right';
  const eye = applyShapeFamily({ kind: 'eye', id: 'e', seed: 7, finish: 'shaded', eyebrow: null, shape: { width: 200, height: 100, outerSide: side }, iris: { detail: { density: 0.5 } } } as never, f) as unknown as Record<string, unknown>;
  const spec = EyeSpec.parse(eye); const g = openingGeometry(spec.shape, spec.canthi); const scale = Math.abs(m.W) / g.w;
  const place = { x: m.pi[0] - g.pi.x * scale, y: m.ymin + (g.hEff / 2) * scale, scale };
  const shot = (o: Record<string, unknown>, name: string): void => {
    const r = compileScene({ width: m.w, height: m.h, background: '#ffffff', objects: [{ ...o, transform: place }] } as never) as { ok: boolean; svg: string };
    if (!r.ok) throw new Error(`scène invalide ${f}`);
    // La mesure compare l'ENCRE au relevé : le filet de continuité inférieur, ajouté exprès là où la référence n'a rien, en est exclu.
    const svg = name === 'ink-only' ? r.svg.replace(/<path id="[^"]*-rim-lower"[^>]*\/>/, '') : r.svg;
    writeFileSync(`${dir}/${name}-${f}.png`, new Resvg(svg, { fitTo: { mode: 'width', value: m.w } }).render().asPng());
  };
  const lashes = (eye.lashes ?? {}) as { upper?: object };
  shot({ ...eye, lashes: { ...lashes, upper: { ...(lashes.upper ?? {}), material: { base: { type: 'solid', color: '#ff00ff' } } } } }, 'ink-only');
  shot(eye, 'full');
}
