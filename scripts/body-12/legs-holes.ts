/** Localise les pixels « translucides à l'intérieur des jambes » de `legs3d.sty.no-translucent-hole` (même rendu, même critère) et les marque en rouge. */
import { writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { ARCHETYPES, legGeometry, type BodyInput } from '../../src/body';
import { bodyVolumes, renderVolumesPixel } from '../../src/body/volume';
import { referenceAnchor } from '../../tests/body-helpers';
const [arch = 'teenMale', out = '/tmp/b12/holes.png'] = process.argv.slice(2);
const A = referenceAnchor(), raw = ARCHETYPES[arch as keyof typeof ARCHETYPES] as BodyInput, set = bodyVolumes(raw, A, {}), lf = legGeometry(raw, {}, A).frame;
const m = renderVolumesPixel(set, { skin: '#c99a76', heightPx: 520, camera: { yaw: 0, pitch: 0, pivot: { x: 0, y: 0, z: 0 } }, uid: 'l3' }), { w, h, rgba } = m.pixels, b = m.bounds, py = h / (b.y1 - b.y0);
const al = (x: number, y: number): number => rgba[(y * w + x) * 4 + 3]! / 255;
const pts: Array<[number, number, number]> = []; let solid = 0;
for (let y = Math.round((lf.y.crotch - b.y0) * py); y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const q = al(x, y); if (q >= 0.9) { solid++; continue; } if (q <= 0.04) continue; let e = false; for (let dy = -2; dy <= 2 && !e; dy++) for (let dx = -2; dx <= 2; dx++) if (al(x + dx, y + dy) <= 0.04) { e = true; break; } if (!e) pts.push([x, y, q]); }
console.log(arch, 'trous', pts.length, 'opaques', solid, 'ratio', ((100 * pts.length) / solid).toFixed(3), '%');
const byRow = new Map<number, number[]>(); for (const [x, y] of pts) byRow.set(y, [...(byRow.get(y) ?? []), x]);
for (const [y, xs] of [...byRow].sort((p, q) => p[0] - q[0])) console.log('y', y, '(', ((y / py + b.y0) / lf.body.h).toFixed(3), 'h) x', xs.join(','), 'alpha', pts.filter((p) => p[1] === y).map((p) => p[2].toFixed(2)).join(','));
const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="100%" height="100%" fill="#3b4157"/><image width="${w}" height="${h}" href="data:image/png;base64,${Buffer.from(new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${b.x0} ${b.y0} ${b.x1 - b.x0} ${b.y1 - b.y0}" width="${w}" height="${h}">${m.svg}</svg>`).render().asPng()).toString('base64')}"/>${pts.map(([x, y]) => `<circle cx="${x + 0.5}" cy="${y + 0.5}" r="6" fill="none" stroke="#ff2030" stroke-width="2"/>`).join('')}</svg>`;
writeFileSync(out, new Resvg(svg).render().asPng()); console.log('->', out);
