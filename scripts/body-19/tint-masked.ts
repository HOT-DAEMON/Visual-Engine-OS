/** Itération 19 : teinte visage / PEAU du corps (médiane sur les seuls pixels de peau) à plusieurs lacets. Usage : tsx tint-masked.ts '[[arch, graine, lacet, neckLean]…]' — une ligne JSON par cas ; compare à la fenêtre non filtrée. */
import { Resvg } from '@resvg/resvg-js';
import { bodyHost } from '../lib/body-host';
import { T, backFigure } from '../lib/figure-back';
import { skinPick } from '../lib/skin-pick';
import { SKIN_TINT_DE_MAX, profileWindows, skinTintMeasure, skinTintMeasureMasked } from '../../src/verify/skin-tint';
const cases: Array<[string, number, number, number?, ('1' | 'seam')?]> = JSON.parse(process.argv[2] ?? '[]'), VB = '40 -10 300 330';
for (const [arch, seed, yaw, lean = 1, anchor = 'seam'] of cases) {
  const f = backFigure(arch, seed, yaw, VB, 900, 'auto', { noHeadNeck: true, noClip: true, neckTopFlat: 1, neckForward: 'auto', skinAnchor: anchor === 'seam' ? 'seam' as const : true, ...(lean ? { vol: { torso: { neckLean: lean } } } : {}) }), r = new Resvg(f.svg).render(), a = bodyHost(seed).a;
  const w = profileWindows(450, Math.round((T.y + T.scale * a.chinY + 10) * 3), a.h * T.scale * 3, Math.max(yaw, 20), 1), img = { w: r.width, h: r.height, rgba: r.pixels as unknown as Uint8ClampedArray };
  const pick = skinPick(f, VB, 900), raw = skinTintMeasure({ img, ...w }), m = skinTintMeasureMasked({ img, ...w, bodyPick: pick }), cr = w.body.x1 - w.body.x0, held = { x0: w.body.x0 - Math.round(cr * 0.6), x1: w.body.x1 + Math.round(cr * 0.6), y0: w.body.y0 + Math.round(0.04 * a.h * T.scale * 3), y1: w.body.y1 + Math.round(0.08 * a.h * T.scale * 3) }, hm = skinTintMeasureMasked({ img, face: w.face, body: held, bodyPick: pick });
  console.log(JSON.stringify({ arch, seed, yaw, lean, anchor, heldOutDE76: +hm.dE.toFixed(2), heldOutN: hm.n, n: m.n, face: m.face, bodyRaw: raw.body, bodySkin: m.body, dE76Raw: +raw.dE.toFixed(2), dE76Skin: +m.dE.toFixed(2), dL: +m.dL.toFixed(2), dAB: +m.dAB.toFixed(2), okSkin: m.dE <= SKIN_TINT_DE_MAX }));
}
