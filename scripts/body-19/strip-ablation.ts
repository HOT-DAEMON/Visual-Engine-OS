/** Itération 19 : d'où vient la bande violette au haut du cou du corps (180°, 135°) ? Couleur d'un point du corps (coordonnées de scène x, y) selon l'ombrage retenu : défaut, sans occlusion, sans ombre portée, sans les deux, et normale et propriétaire du pixel. Usage : tsx strip-ablation.ts <lacet> <sx> <sy> [graine] */
import { bodyHost } from '../lib/body-host';
import { T, backFigure } from '../lib/figure-back';
import { gbufferOf, renderVolumesPixel } from '../../src/body/volume/pixel';
const yaw = Number(process.argv[2] ?? '180'), sx = Number(process.argv[3] ?? '188.9'), sy = Number(process.argv[4] ?? '92.2'), seed = Number(process.argv[5] ?? '3'), H = bodyHost(seed);
const f = backFigure('adultMale', seed, yaw, '60 20 200 200', 900, 'auto', { skinAnchor: true, vol: { torso: { neckLean: 1 } } });
const base = { skin: H.skin, heightPx: 1400, camera: f.camera, uid: 'st', skinAnchor: true } as never, g = gbufferOf(f.set, base), vx = (sx - T.x) / T.scale, vy = (sy - T.y) / T.scale;
const gx = Math.floor((vx - g.x0) * g.ppu), gy = Math.floor((vy - g.y0) * g.ppu), key = gy * g.W + gx, id = g.id[key]!;
console.log(JSON.stringify({ yaw, sx, sy, vx: +vx.toFixed(1), vy: +vy.toFixed(1), owner: id >= 0 ? g.ids[id] : null, normalView: [g.nx[key], g.ny[key], g.nz[key]].map((v) => +v!.toFixed(2)), chinYraised: +f.anchor.chinY.toFixed(1) }));
for (const [name, extra] of [['defaut', {}], ['sans-occlusion', { ao: 0 }], ['sans-ombre-portee', { shadowReach: 0.001 }], ['sans-les-deux', { ao: 0, shadowReach: 0.001 }], ['sans-rainure', { groove: 0 }]] as Array<[string, object]>) {
  const m = renderVolumesPixel(f.set, { ...(base as object), ...extra } as never), k = m.pixels.w / g.W, i = (Math.floor(gy * k) * m.pixels.w + Math.floor(gx * k)) * 4;
  console.log(JSON.stringify({ variante: name, rgb: [...m.pixels.rgba.slice(i, i + 3)] }));
}
