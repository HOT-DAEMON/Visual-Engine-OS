/** Itération 17 : écart horizontal (en hauteurs de tête, de profil) entre le centre du bloc de cou de la tête 3D et le centre du cou du corps, sous le menton, sans hypothèse de signe.
 * Usage : tsx neck-center-px.ts '[[arch, graine, lean]…]' [lacet=90]. Une ligne JSON par cas : centre tête, centre corps, écart (px puis h ; > 0 = le corps est plus à DROITE de l'image que le bloc de cou de la tête). */
import { Resvg } from '@resvg/resvg-js';
import { BG, bodyHost } from '../lib/body-host';
import { T, backFigure } from '../lib/figure-back';
const hex = BG.replace('#', ''), bg = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
const cases: Array<[string, number, number]> = JSON.parse(process.argv[2] ?? '[]'), yaw = Number(process.argv[3] ?? 90);
const render = (svg: string) => { const r = new Resvg(svg).render(); return { w: r.width, rgba: r.pixels as unknown as Uint8Array }; };
/** Centre de la suite de pixels non-fond qui contient la colonne `x0` sur la rangée `y`. */
function runCenter(img: { w: number; rgba: Uint8Array }, y: number, x0: number): { c: number; w: number } | null {
  const is = (x: number) => { const i = (y * img.w + x) * 4; return img.rgba[i + 3]! > 128 && (Math.abs(img.rgba[i]! - bg[0]!) + Math.abs(img.rgba[i + 1]! - bg[1]!) + Math.abs(img.rgba[i + 2]! - bg[2]!)) > 24; };
  if (!is(x0)) return null;
  let l = x0, r = x0; while (l > 0 && is(l - 1)) l--; while (r < img.w - 1 && is(r + 1)) r++;
  return { c: (l + r) / 2, w: r - l + 1 };
}
for (const [arch, seed, lean] of cases) {
  const a = bodyHost(seed).a, hPx = a.h * T.scale * 3, chinRow = Math.round((T.y + T.scale * a.chinY + 10) * 3);
  const vol = lean > 0 ? { vol: { torso: { neckLean: lean } } } : {};
  const body = render(backFigure(arch, seed, yaw, '40 -10 300 330', 900, 'auto', { noClip: true, noHeadNeck: true, skinAnchor: true, ...vol }).compose(true, false));
  const head = render(backFigure(arch, seed, yaw, '40 -10 300 330', 900, 'auto', { noClip: true, noHeadNeck: false, skinAnchor: true }).compose(false, true));
  const rows = [0.04, 0.07, 0.10].map((k) => Math.round(chinRow + k * hPx)), out = rows.map((y) => { const h = runCenter(head, y, 450), b = runCenter(body, y, 450); return h && b ? { dxH: +((b.c - h.c) / hPx).toFixed(3), headW: h.w, bodyW: b.w } : null; });
  console.log(JSON.stringify({ arch, seed, lean, yaw, hPx: Math.round(hPx), rows: out }));
}
