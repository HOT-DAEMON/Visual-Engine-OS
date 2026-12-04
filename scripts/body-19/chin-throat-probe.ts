/** Itération 19 : prototype du critère d'alignement tête / cou sur l'image de profil. Distance horizontale (h, + = menton en avant) entre le bas du menton (couche tête seule) et le bord avant de la silhouette du corps juste sous le menton (gorge). Usage : tsx chin-throat-probe.ts <arch> <graine> <lacet> '[[nom, options backFigure]…]' */
import { Resvg } from '@resvg/resvg-js';
import { bodyHost, BG } from '../lib/body-host';
import { T, backFigure } from '../lib/figure-back';
import { headNeckAlignMeasure, verifyHeadNeckAlignment } from '../../src/verify/head-neck-alignment';
const arch = process.argv[2] ?? 'adultMale', seed = Number(process.argv[3] ?? '3'), yaw = Number(process.argv[4] ?? '90'), cases: Array<[string, Record<string, unknown>]> = JSON.parse(process.argv[5] ?? '[["auto",{"neckForward":"auto"}]]'), H = bodyHost(seed), hPx = H.a.h * T.scale * 3, hex = BG.replace('#', ''), bg = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
for (const [name, opt] of cases) {
  const f = backFigure(arch, seed, yaw, '40 -10 300 330', 900, 'auto', { noHeadNeck: true, noClip: true, skinAnchor: 'seam', neckTopFlat: 1, vol: { torso: { neckLean: 1 } }, ...opt } as never);
  const r = (svg: string) => { const q = new Resvg(svg).render(); return { w: q.width, h: q.height, rgba: q.pixels as unknown as Uint8ClampedArray }; };
  const m = headNeckAlignMeasure(r(f.compose(false, true)), r(f.compose(true, false)), bg, hPx, yaw), c = verifyHeadNeckAlignment(m, yaw);
  console.log(JSON.stringify({ arch, seed, yaw, cas: name, chinRow: m.chinRow, chinOffsetH: m.offsetH === null ? null : +m.offsetH.toFixed(3), status: c.status, neckForward: +f.neckForward.toFixed(3) }));
}
