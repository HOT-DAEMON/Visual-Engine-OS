/** Itération 16 : mesure du haut du cou exposé. Usage : tsx neck-top-numbers.ts '[[arch, graine, lacet, raise, anchor?, lean?]…]' — une ligne JSON par cas. */
import { Resvg } from '@resvg/resvg-js';
import { BG, bodyHost } from '../lib/body-host';
import { T, backFigure } from '../lib/figure-back';
import { NECK_TOP_RUN_MAX, neckTopExposure } from '../../src/verify/neck-top';
const hex = BG.replace('#', ''), bg = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
const cases: Array<[string, number, number, number | 'auto', number?, number?, (number | 'auto')?]> = JSON.parse(process.argv[2] ?? '[]');
const px = (svg: string) => { const r = new Resvg(svg).render(); return { w: r.width, h: r.height, rgba: r.pixels as unknown as Uint8ClampedArray }; };
for (const [arch, seed, yaw, raise, anchor, lean, fwd] of cases) {
  const f = backFigure(arch, seed, yaw, '40 -10 300 330', 900, raise, { noHeadNeck: true, noClip: true, ...(lean ? { vol: { torso: { neckLean: lean } } } : {}), ...(anchor ? { skinAnchor: true } : {}), ...(fwd ? { neckForward: fwd } : {}) }), a = bodyHost(seed).a;
  const chinRow = Math.round((T.y + T.scale * a.chinY + 10) * 3), rowMax = chinRow + Math.round(0.05 * a.h * T.scale * 3);
  const m = neckTopExposure({ both: px(f.compose(true, true)), head: px(f.compose(false, true)), bg, rowMin: 0, rowMax });
  console.log(JSON.stringify({ arch, seed, yaw, raise, lean: lean ?? 0, forward: +(f.neckForward).toFixed(3), rowMax, exposed: m.exposed, maxRun: m.maxRun, ok: m.maxRun <= NECK_TOP_RUN_MAX }));
}
