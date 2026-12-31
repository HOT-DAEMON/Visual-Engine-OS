import { parseHex } from '../core/color';
import { lin, labOfLinear, type Lab } from '../relief/oklab';
import type { SkinImages } from '../skin/chroma/raster';

/** Composite d'un calque de complexion sur la teinte de base (même ordre de fusion que le SVG), en OKLab : c'est l'image RENDUE qui est mesurée. */
export function compositeLab(im: SkinImages, skin: string): (Lab | null)[] {
  const base = parseHex(skin), out: (Lab | null)[] = new Array<Lab | null>(im.w * im.h).fill(null);
  for (let k = 0; k < im.w * im.h; k++) {
    if (!im.mask[k]) continue;
    const j = k * 4, v = [0, 0, 0];
    for (let c = 0; c < 3; c++) {
      let x = (base[c]! * im.mul[j + c]!) / 255;
      x = Math.min(255, x / Math.max(1e-3, 1 - im.dodge[j + c]! / 255));
      x += (im.coat[j + c]! - x) * (im.coat[j + 3]! / 255);
      x += ((255 - x) * im.screen[j + c]!) / 255;
      v[c] = x;
    }
    const lab = labOfLinear(lin(v[0]!), lin(v[1]!), lin(v[2]!));
    out[k] = im.sampler.style.mono ? { L: lab.L, a: 0, b: 0 } : lab;
  }
  return out;
}
export const deltaE = (a: Lab, b: Lab): number => Math.hypot(a.L - b.L, a.a - b.a, a.b - b.b);
export interface Diff { readonly changed: number; readonly mean: number; readonly peak: number }
/** Écart entre deux rendus : part de pixels visiblement différents (ΔE > 0,012), ΔE moyen de ceux-ci et 99ᵉ centile. */
export function diffImages(a: readonly (Lab | null)[], b: readonly (Lab | null)[]): Diff {
  const d: number[] = [];
  let n = 0;
  for (let k = 0; k < a.length; k++) if (a[k] && b[k]) { n++; const e = deltaE(a[k]!, b[k]!); if (e > 0.012) d.push(e); }
  d.sort((x, y) => x - y);
  return { changed: n ? d.length / n : 0, mean: d.length ? d.reduce((s, x) => s + x, 0) / d.length : 0, peak: d.length ? d[Math.floor(d.length * 0.99)]! : 0 };
}
/** Énergie de détail fin (moyenne du laplacien de L) : mesure la suppression du microdétail par un style. */
export function detailEnergy(im: SkinImages, lab: readonly (Lab | null)[]): number {
  let s = 0, n = 0;
  for (let y = 1; y < im.h - 1; y++) for (let x = 1; x < im.w - 1; x++) {
    const k = y * im.w + x, c = lab[k], l = lab[k - 1], r = lab[k + 1], u = lab[k - im.w], d = lab[k + im.w];
    if (c && l && r && u && d) { s += Math.abs(4 * c.L - l.L - r.L - u.L - d.L); n++; }
  }
  return n ? s / n : 0;
}
