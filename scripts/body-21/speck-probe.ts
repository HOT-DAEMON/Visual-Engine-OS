/** Itération 21 : quels volumes sont sous un pixel de l'image (G-buffer du corps) ? Usage : tsx speck-probe.ts arch hôte lacet x y [rayon px image] ; viewBox '40 -10 300 330', image 900 px. */
import { backFigure, T } from '../lib/figure-back';
import { gbufferOf } from '../../src/body/volume/pixel';
const [arch = 'child', seed = '7', yaw = '180', xs = '265', ys = '475', rs = '8'] = process.argv.slice(2);
const f = backFigure(arch, Number(seed), Number(yaw), '40 -10 300 330', 900, 'auto', { skinAnchor: 'seam', neckForward: 'auto', vol: { torso: { neckLean: 1 } } }), g = gbufferOf(f.set, { skin: f.skin, heightPx: 1400, camera: f.camera, uid: 'sp', skinAnchor: true } as never);
const bx = (40 + Number(xs) / 3 - T.x) / T.scale, by = (-10 + Number(ys) / 3 - T.y) / T.scale, r = Number(rs) / 3 / T.scale, cnt = new Map<string, { n: number; z: number; kind: string }>();
for (let py = Math.floor((by - r - g.y0) * g.ppu); py <= Math.ceil((by + r - g.y0) * g.ppu); py++) for (let px = Math.floor((bx - r - g.x0) * g.ppu); px <= Math.ceil((bx + r - g.x0) * g.ppu); px++) {
  if (px < 0 || py < 0 || px >= g.W || py >= g.Hh) continue; const k = py * g.W + px, id = g.id[k]!; if (id < 0) continue; const nm = g.ids[id]!, c = cnt.get(nm) ?? { n: 0, z: 0, kind: g.meta[id]?.kind ?? '?' }; c.n++; c.z += g.depth[k]!; cnt.set(nm, c);
}
console.log(JSON.stringify({ arch, seed, at: [Number(xs), Number(ys)], volumes: [...cnt.entries()].sort((a, b) => b[1].n - a[1].n).map(([k, v]) => `${k}[${v.kind}]:${v.n}px z̄=${(v.z / v.n).toFixed(1)}`) }));
