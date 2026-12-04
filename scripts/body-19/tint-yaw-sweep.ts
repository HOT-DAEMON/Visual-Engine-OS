/** Itération 19 : balayage du lacet pour la teinte visage / corps (hôtes, lacets en argument) : RGB et Lab des deux fenêtres, avec ancrage de peau. Usage : tsx tint-yaw-sweep.ts '[hôtes]' '[lacets]' [archétype] */
import { Resvg } from '@resvg/resvg-js';
import { bodyHost } from '../lib/body-host';
import { T, backFigure } from '../lib/figure-back';
import { labOf, profileWindows, skinTintMeasure } from '../../src/verify/skin-tint';
const lean = Number(process.argv[5] ?? '0'), hosts: number[] = JSON.parse(process.argv[2] ?? '[3,11]'), yaws: number[] = JSON.parse(process.argv[3] ?? '[0,20,45,70,90]'), arch = process.argv[4] ?? 'adultMale';
for (const seed of hosts) for (const yaw of yaws) {
  const f = backFigure(arch, seed, yaw, '40 -10 300 330', 900, 'auto', { noHeadNeck: true, noClip: true, skinAnchor: true, ...(lean ? { vol: { torso: { neckLean: lean } } } : {}) }), r = new Resvg(f.svg).render(), a = bodyHost(seed).a;
  const w = profileWindows(450, Math.round((T.y + T.scale * a.chinY + 10) * 3), a.h * T.scale * 3, Math.max(yaw, 20), 1), m = skinTintMeasure({ img: { w: r.width, h: r.height, rgba: r.pixels as unknown as Uint8ClampedArray }, ...w });
  const lf = labOf(m.face), lb = labOf(m.body), r1 = (v: number[]) => v.map((x) => +x.toFixed(1));
  console.log(JSON.stringify({ arch, seed, yaw, lean, face: m.face, body: m.body, labFace: r1(lf), labBody: r1(lb), dL: +(lb[0] - lf[0]).toFixed(2), dChroma: +(Math.hypot(lb[1], lb[2]) - Math.hypot(lf[1], lf[2])).toFixed(2), dE76: +m.dE.toFixed(2) }));
}
