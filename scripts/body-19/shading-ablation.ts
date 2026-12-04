/** Itération 19 : ablation de l'ombrage sur la peau du cou près du menton. Médiane de la couleur des pixels de PEAU (cou, tronc) de la fenêtre, par variante : défaut, sans occlusion, sans ombre portée, sans les deux. Usage : tsx shading-ablation.ts <graine> <lacet> [archétype] */
import { bodyHost } from '../lib/body-host';
import { backFigure } from '../lib/figure-back';
import { gbufferOf, renderVolumesPixel } from '../../src/body/volume/pixel';
import { labOf, medianRgbPicked } from '../../src/verify/skin-tint';
const seed = Number(process.argv[2] ?? '3'), yaw = Number(process.argv[3] ?? '45'), arch = process.argv[4] ?? 'adultMale', H = bodyHost(seed);
const f = backFigure(arch, seed, yaw, '40 -10 300 330', 900, 'auto', { noHeadNeck: true, noClip: true, skinAnchor: true });
const base = { skin: H.skin, heightPx: 1400, camera: f.camera, uid: 'ab', skinAnchor: true } as never, g = gbufferOf(f.set, base);
const variants: Array<[string, object]> = [['defaut', {}], ['sans-occlusion', { ao: 0 }], ['sans-ombre-portee', { shadowReach: 0.001 }], ['sans-les-deux', { ao: 0, shadowReach: 0.001 }]];
const vx0 = -0.04 * H.a.h, vx1 = 0.04 * H.a.h, vy0 = H.a.chinY + 0.02 * H.a.h, vy1 = H.a.chinY + 0.12 * H.a.h;
for (const [name, extra] of variants) {
  const m = renderVolumesPixel(f.set, { ...(base as object), ...extra } as never), k = m.pixels.w / g.W;
  const pick = (x: number, y: number): boolean => { const px = Math.floor(x / k), py = Math.floor(y / k), id = g.id[py * g.W + px]; return id !== undefined && id >= 0 && f.set.byId.get(g.ids[id]!)?.kind === 'skin'; };
  const box = { x0: Math.floor((vx0 - g.x0) * g.ppu * k), x1: Math.ceil((vx1 - g.x0) * g.ppu * k), y0: Math.floor((vy0 - g.y0) * g.ppu * k), y1: Math.ceil((vy1 - g.y0) * g.ppu * k) };
  const r = medianRgbPicked(m.pixels, box, pick), lab = labOf(r.rgb);
  console.log(JSON.stringify({ arch, seed, yaw, variante: name, n: r.n, rgb: r.rgb, L: +lab[0].toFixed(1), a: +lab[1].toFixed(1), b: +lab[2].toFixed(1), faceCible: H.skin }));
}
