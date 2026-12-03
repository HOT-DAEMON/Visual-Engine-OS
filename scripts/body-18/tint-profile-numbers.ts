/** Itération 18 : écart de teinte visage / corps (ΔE76) de profil et de trois quarts. Usage : tsx tint-profile-numbers.ts '[[arch, graine, lacet, anchor 0|1]…]' — une ligne JSON par cas. */
import { Resvg } from '@resvg/resvg-js';
import { bodyHost } from '../lib/body-host';
import { T, backFigure } from '../lib/figure-back';
import { SKIN_TINT_DE_MAX, profileWindows, skinTintMeasure } from '../../src/verify/skin-tint';
const cases: Array<[string, number, number, number]> = JSON.parse(process.argv[2] ?? '[]');
for (const [arch, seed, yaw, anchor] of cases) {
  const f = backFigure(arch, seed, yaw, '40 -10 300 330', 900, 'auto', { noHeadNeck: true, noClip: true, ...(anchor ? { skinAnchor: true } : {}) }), r = new Resvg(f.svg).render(), a = bodyHost(seed).a;
  const w = profileWindows(450, Math.round((T.y + T.scale * a.chinY + 10) * 3), a.h * T.scale * 3, yaw, Math.sin((yaw * Math.PI) / 180) >= 0 ? 1 : -1), m = skinTintMeasure({ img: { w: r.width, h: r.height, rgba: r.pixels as unknown as Uint8ClampedArray }, ...w });
  console.log(JSON.stringify({ arch, seed, yaw, anchor, face: m.face, body: m.body, dE76: +m.dE.toFixed(2), ok: m.dE <= SKIN_TINT_DE_MAX, windows: w }));
}
