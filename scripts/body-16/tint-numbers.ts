/** Itération 16 : écart de teinte visage / corps (ΔE76) de face. Usage : tsx tint-numbers.ts '[[arch, graine, anchor 0|1]…]' */
import { Resvg } from '@resvg/resvg-js';
import { bodyHost } from '../lib/body-host';
import { T, backFigure } from '../lib/figure-back';
import { SKIN_TINT_DE_MAX, frontWindows, skinTintMeasure } from '../../src/verify/skin-tint';
const cases: Array<[string, number, number]> = JSON.parse(process.argv[2] ?? '[]');
for (const [arch, seed, anchor] of cases) {
  const f = backFigure(arch, seed, 0, '40 -10 300 330', 900, 0.12, { noHeadNeck: true, noClip: true, ...(anchor ? { skinAnchor: true } : {}) }), r = new Resvg(f.svg).render(), a = bodyHost(seed).a;
  const w = frontWindows(450, Math.round((T.y + T.scale * a.chinY + 10) * 3), a.h * T.scale * 3), m = skinTintMeasure({ img: { w: r.width, h: r.height, rgba: r.pixels as unknown as Uint8ClampedArray }, ...w });
  console.log(JSON.stringify({ arch, seed, anchor, face: m.face, body: m.body, dE76: +m.dE.toFixed(2), ok: m.dE <= SKIN_TINT_DE_MAX }));
}
