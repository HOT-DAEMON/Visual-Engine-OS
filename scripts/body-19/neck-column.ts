/** Itération 19 : colonne verticale du G-buffer au haut du cou : propriétaire, normale vue et profondeur par pas de 2 unités de scène. Usage : tsx neck-column.ts <lacet> <sx> <sy0> <sy1> [graine] [neckLean] */
import { bodyHost } from '../lib/body-host';
import { T, backFigure } from '../lib/figure-back';
import { gbufferOf } from '../../src/body/volume/pixel';
const [yawS = '180', sxS = '188.9', y0S = '88', y1S = '110', seedS = '3', leanS = '1'] = process.argv.slice(2), seed = Number(seedS), H = bodyHost(seed);
const f = backFigure('adultMale', seed, Number(yawS), '60 20 200 200', 900, 'auto', { skinAnchor: true, vol: { torso: { ...(Number(leanS) ? { neckLean: Number(leanS) } : {}), ...(process.argv[7] ? { neckTopFlat: Number(process.argv[7]) } : {}) } } });
const g = gbufferOf(f.set, { skin: H.skin, heightPx: 1400, camera: f.camera, uid: 'st', skinAnchor: true } as never), vx = (Number(sxS) - T.x) / T.scale;
for (let sy = Number(y0S); sy <= Number(y1S); sy += 2) {
  const vy = (sy - T.y) / T.scale, gx = Math.floor((vx - g.x0) * g.ppu), gy = Math.floor((vy - g.y0) * g.ppu), k = gy * g.W + gx, id = g.id[k]!;
  console.log(JSON.stringify({ sy, vy: +vy.toFixed(0), owner: id >= 0 ? g.ids[id] : null, n: [g.nx[k], g.ny[k], g.nz[k]].map((v) => +v!.toFixed(2)), depth: +g.depth[k]!.toFixed(1) }));
}
console.log(JSON.stringify({ neckTopY: +(f.anchor.chinY - 0.12 * f.anchor.h).toFixed(1), baseY: 'voir ancre' }));
