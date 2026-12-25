import { writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { compileScene, generateRandomFace } from '../src';
import { shapeFamilyForSeed } from '../src/generation/eye-shape-families51';
import { png, sheet } from './artefacts-eyes-pass51';

/**
 * Têtes entières (mode `rich`) dont les yeux tirent une enveloppe tracée : `planche-tetes`, trois têtes pleine taille et `regards-sur-tetes` (gros plans).
 * Usage : `tsx scripts/artefacts-eyes-pass51-heads.ts [début] [nombre]`.
 */
type Obj = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const [from = '1', count = '8'] = process.argv.slice(2);
const seeds: number[] = [];
for (let s = Number(from); seeds.length < Number(count); s++) if (shapeFamilyForSeed(s)) seeds.push(s);
const W = 900, H = 1050, Z = 4;
const svgOf = (objects: Obj[]): string => (compileScene({ width: W, height: H, background: '#f4ede6', objects } as never) as { svg: string }).svg;
const raster = (svg: string, width: number): { px: Buffer; w: number; h: number; png: () => Buffer } => { const i = new Resvg(svg, { fitTo: { mode: 'width', value: width } }).render(); return { px: i.pixels, w: i.width, h: i.height, png: () => Buffer.from(i.asPng()) }; };
/** Cadre des yeux = pixels qui changent quand on retire les yeux de la scène (indépendant de la façon dont le visage les place). */
function eyeBox(objects: Obj[]): [number, number, number, number] {
  const a = raster(svgOf(objects), W), b = raster(svgOf(objects.filter((o) => o.kind !== 'eye')), W);
  let x0 = W, y0 = H, x1 = 0, y1 = 0;
  for (let i = 0; i < a.px.length; i += 4) {
    if (Math.abs(a.px[i]! - b.px[i]!) + Math.abs(a.px[i + 1]! - b.px[i + 1]!) + Math.abs(a.px[i + 2]! - b.px[i + 2]!) <= 24) continue;
    const x = (i / 4) % W, y = Math.floor(i / 4 / W); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  return [x0, y0, x1, y1];
}
const cells: { label: string; png: Buffer }[] = []; const close: { label: string; png: Buffer }[] = [];
for (const [i, seed] of seeds.entries()) {
  const f = generateRandomFace(seed, { id: 'f0', transform: { x: 450, y: 520, scale: 1 }, eyePreset: 'full', eyeFeatureVariation: 'rich' } as never) as unknown as { objects: Obj[] };
  const eye = f.objects.find((o) => o.kind === 'eye')!; const m = eye.shape.ink;
  const label = `#${seed} ${eye.shape.style}${m ? ` ← ${m.upper}/${m.lower}/${m.crease}` : ''}`;
  cells.push({ label, png: png(f.objects, W, H, i < 3 ? `tete-${seed}` : null) });
  const [x0, y0, x1, y1] = eyeBox(f.objects); const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; const vw = Math.max(x1 - x0 + 12, (y1 - y0 + 12) * 2.2), vh = vw / 2.2;
  const big = raster(svgOf(f.objects), W * Z).png().toString('base64');
  const crop = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="364" viewBox="${(cx - vw / 2) * Z} ${(cy - vh / 2) * Z} ${vw * Z} ${vh * Z}"><image width="${W * Z}" height="${H * Z}" href="data:image/png;base64,${big}"/></svg>`;
  close.push({ label, png: Buffer.from(new Resvg(crop).render().asPng()) });
}
sheet(cells, 4, 450, 525, 'planche-tetes');
sheet(close, 2, 800, 364, 'regards-sur-tetes');
writeFileSync('artefacts/eyes-pass51/tetes-graines.txt', seeds.join(' ') + '\n');
