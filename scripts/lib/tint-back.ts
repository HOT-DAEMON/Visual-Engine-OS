/** Itération 19 : teinte de la couture de DOS / 135° (figure complète, cou de la tête et découpage actifs). Peau de la NUQUE de la tête (couche tête seule, pixels à ΔE76 < 22 de la peau de l'hôte, 0,08 à 0,01 h au-dessus du découpage) contre peau du COU du corps (G-buffer) à 0,02 – 0,12 h sous le découpage (mesure) et à 0,12 – 0,22 h (contrôle, non utilisé pour le réglage). Colonnes : ±`measHalfW` h autour de l'axe (défaut 0,25). `dE76` et `heldOutDE76` valent null sous 100 pixels de peau (nuque cachée par les cheveux : non concluant). */
import { Resvg } from '@resvg/resvg-js';
import type { Raster } from '../../src/verify/neck-top';
import { labOf, medianRgbPicked } from '../../src/verify/skin-tint';
import { BG, bodyHost } from './body-host';
import { T, type BackFigure } from './figure-back';
import { skinPick } from './skin-pick';
export interface BackTint { readonly headSkinPx: number; readonly bodySkinPx: number; readonly dE76: number | null; readonly dL: number | null; readonly heldOutDE76: number | null; /** Itération 21 : médianes RGB (nuque de la tête, cou du corps). */ readonly /** Itération 22 : la référence est la nuque de la tête SANS cheveux (nuque cachée), pas la nuque rendue. */ hiddenNapeRef?: boolean; readonly headRgb?: readonly number[]; readonly bodyRgb?: readonly number[] }
export function backTint(f: BackFigure, seed: number, viewBox = '40 -10 300 330', measHalfW = 0.25): BackTint {
  const H = bodyHost(seed), [vx0, vy0, vw] = viewBox.split(' ').map(Number) as [number, number, number, number], k = 900 / vw, hPx = H.a.h * T.scale * k, hex = BG.replace('#', ''), bg = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)), sl = labOf([1, 3, 5].map((i) => parseInt(H.skin.slice(i, i + 2), 16)));
  const rd = (svg: string): Raster => { const q = new Resvg(svg).render(); return { w: q.width, h: q.height, rgba: q.pixels as unknown as Uint8ClampedArray }; };
  const head = rd(f.compose(false, true)), body = rd(f.compose(true, false)), clipRow = Math.round((f.seamY - vy0) * k), cx = Math.round((T.x - vx0) * k);
  const isSkinHead = (x: number, y: number): boolean => { const i = (y * head.w + x) * 4, R = head.rgba[i]!, G = head.rgba[i + 1]!, B = head.rgba[i + 2]!; if (Math.abs(R - bg[0]!) + Math.abs(G - bg[1]!) + Math.abs(B - bg[2]!) < 12) return false; const l = labOf([R, G, B]); return Math.hypot(l[0] - sl[0], l[1] - sl[1], l[2] - sl[2]) < 22 && Math.abs(l[1] - sl[1]) < 9 && Math.abs(l[2] - sl[2]) < 9; }; // Itération 22 : + a*, b* à 9 près (les cheveux gris et blancs comptaient comme peau)
  const x0 = cx - Math.round(measHalfW * hPx), x1 = cx + Math.round(measHalfW * hPx), hb = medianRgbPicked(head, { x0, x1, y0: Math.round(clipRow - 0.08 * hPx), y1: Math.round(clipRow - 0.01 * hPx) }, isSkinHead), pick = skinPick(f, viewBox, 900);
  const bb = medianRgbPicked(body, { x0, x1, y0: Math.round(clipRow + 0.02 * hPx), y1: Math.round(clipRow + 0.12 * hPx) }, pick), lo = medianRgbPicked(body, { x0, x1, y0: Math.round(clipRow + 0.12 * hPx), y1: Math.round(clipRow + 0.22 * hPx) }, pick);
  const hidden = hb.n < 100 && f.napeSource === 'bald', refRgb = hidden ? [...f.napeTarget] : hb.rgb, a = labOf(refRgb), b = labOf(bb.rgb), c = labOf(lo.rgb), ok = (hb.n >= 100 || hidden) && bb.n >= 100, d = (p: number[], q: number[]): number => Math.hypot(p[0]! - q[0]!, p[1]! - q[1]!, p[2]! - q[2]!);
  return { headSkinPx: hb.n, bodySkinPx: bb.n, dE76: ok ? d(a, b) : null, dL: ok ? b[0]! - a[0]! : null, heldOutDE76: ok && lo.n >= 100 ? d(a, c) : null, headRgb: refRgb, bodyRgb: bb.rgb, ...(hidden ? { hiddenNapeRef: true } : {}) };
}
