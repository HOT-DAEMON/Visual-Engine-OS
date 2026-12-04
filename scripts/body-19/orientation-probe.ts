/** Itération 19 : détecteurs d'orientation de la tête sur l'IMAGE (couche tête seule). Pour chaque lacet et orientation (fix = headYawFor, old = même lacet), décalage horizontal (en h) du centre des pixels de sclérotique (blanc) et des pixels de peau par rapport au centre de la silhouette de la tête, signé par le sens de l'avant du corps (sin lacet). Usage : tsx orientation-probe.ts <arch> <graine> '[lacets]' */
import { Resvg } from '@resvg/resvg-js';
import { bodyHost, BG } from '../lib/body-host';
import { T, backFigure } from '../lib/figure-back';
import { facingImageMeasure, verifyFacingImage } from '../../src/verify/facing-image';
const arch = process.argv[2] ?? 'adultMale', seed = Number(process.argv[3] ?? '3'), yaws: number[] = JSON.parse(process.argv[4] ?? '[45,90,135]'), H = bodyHost(seed), hex = BG.replace('#', ''), bg = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
const skinRgb = [1, 3, 5].map((i) => parseInt(H.skin.slice(i, i + 2), 16)) as [number, number, number], hPx = H.a.h * T.scale * 3, bgc = bg as [number, number, number];
for (const yaw of yaws) for (const mode of ['fix', 'old'] as const) {
  const f = backFigure(arch, seed, yaw, '40 -10 300 330', 900, 'auto', { noHeadNeck: true, noClip: true, ...(mode === 'old' ? { headYaw: yaw } : {}) }), r = new Resvg(f.compose(false, true)).render();
  const m = facingImageMeasure({ w: r.width, h: r.height, rgba: r.pixels as unknown as Uint8ClampedArray }, bgc, skinRgb, hPx, yaw), c = verifyFacingImage(m, yaw);
  console.log(JSON.stringify({ arch, seed, yaw, mode, skinPx: m.skinPx, skinOffsetH: m.skinOffsetH === null ? null : +m.skinOffsetH.toFixed(3), scleraPx: m.scleraPx, scleraOffsetH: m.scleraOffsetH === null ? null : +m.scleraOffsetH.toFixed(3), status: c.status }));
}
