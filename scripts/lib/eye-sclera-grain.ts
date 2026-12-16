import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import { compileScene } from '../../src';
import { openingGeometry } from '../../src/geometry/eye';
import { resolveEye } from '../../src/render/eye/eye';
import { irisCenter, irisRadii } from '../../src/render/eye/helpers';
import { EyeSpec } from '../../src/schema';

/** Grain de la sclère du MOTEUR, mesuré comme celui des références (`scripts/eye-refs/sclera_grain.py`, passe 43 : sensible au grain épars). Le masque (ouverture privée de l'iris × 1,06) est dessiné par resvg avec la même transformation que l'œil. */
export interface Grain { sd: number; sparse: number; tail: number; kurt: number; sigma: number; pixels: number }
const W = 900, H = 600, SC = 3;   // iris ≈ 150-200 px de rayon, comme les références

export function scleraGrain(input: unknown, keep?: string): Grain | null {
  const dir = mkdtempSync(join(tmpdir(), 'grain-')); const eye = resolveEye(EyeSpec.parse(input)); const g = openingGeometry(eye.shape, eye.canthi); const c = irisCenter(eye, g); const { rx, ry } = irisRadii(eye);
  const tr = { x: W / 2, y: H / 2, scale: SC };
  const r: any = compileScene({ width: W, height: H, background: '#ff00ff', objects: [{ kind: 'eye', id: 'e', transform: tr, ...(input as object) }] } as never);
  const open = /<clipPath id="[^"]*-opening"><path d="([^"]+)"/.exec(r.svg as string); if (!open) return null;
  const T = `translate(${W / 2} ${H / 2}) scale(${SC})`;
  const mask = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%" fill="#000"/><g transform="${T}"><path d="${open[1]}" fill="#fff"/><ellipse cx="${c.x}" cy="${c.y}" rx="${rx * 1.06}" ry="${ry * 1.06}" fill="#000"/></g></svg>`;
  const png = (s: string): Buffer => new Resvg(s, { fitTo: { mode: 'width', value: W } }).render().asPng() as Buffer;
  const fi = join(dir, 'e.png'), fm = join(dir, 'm.png'); writeFileSync(fi, png(r.svg as string)); writeFileSync(fm, png(mask));
  if (keep) { writeFileSync(`${keep}.png`, png(r.svg as string)); writeFileSync(`${keep}-mask.png`, png(mask)); }
  return JSON.parse(execFileSync('python3', ['scripts/eye-refs/sclera_grain.py', fi, fm, String(((rx + ry) / 2) * SC)], { encoding: 'utf8' })) as Grain;
}
