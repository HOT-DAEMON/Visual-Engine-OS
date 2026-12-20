import { Resvg } from '@resvg/resvg-js';

interface Img { readonly w: number; readonly h: number; readonly px: Uint8Array }
/** Zone de la bouche (cadre central, résolution native) : le reste du visage est identique d'un tirage à l'autre et noierait la mesure. */
function crop(svg: string, width: number): Img {
  const r = new Resvg(svg, { font: { loadSystemFonts: false }, fitTo: { mode: 'width', value: width } }).render();
  const x0 = Math.floor(r.width * 0.2), x1 = Math.floor(r.width * 0.8), y0 = Math.floor(r.height * 0.15), y1 = Math.floor(r.height * 0.85);
  const w = x1 - x0, h = y1 - y0, px = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) px.set(r.pixels.subarray(((y0 + y) * r.width + x0) * 4, ((y0 + y) * r.width + x1) * 4), y * w * 4);
  return { w, h, px };
}
export interface Diversity { readonly meanPairwise: number; readonly minNearest: number; readonly nearDuplicates: number }
/**
 * Variété MESURÉE sur les images (zone de la bouche, résolution native) : distance quadratique moyenne par canal (0–255) entre toutes les paires,
 * distance minimale au plus proche voisin et nombre de quasi-doublons (plus proche voisin < 2,0). Limite connue : une distance pixel pondère
 * trop les grandes zones (cavité sombre) et pas assez les détails fins (dents, vermillon) — elle ne remplace pas la lecture des planches.
 */
export function diversity(svgs: readonly string[], width = 200): Diversity {
  const imgs = svgs.map((s) => crop(s, width));
  const n = imgs.length;
  const d = (a: Img, b: Img): number => { let s = 0; for (let i = 0; i < a.px.length; i += 4) for (let c = 0; c < 3; c++) { const x = (a.px[i + c] as number) - (b.px[i + c] as number); s += x * x; } return Math.sqrt(s / ((a.px.length / 4) * 3)); };
  const nn = new Array<number>(n).fill(Infinity);
  let sum = 0, cnt = 0;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const v = d(imgs[i] as Img, imgs[j] as Img); sum += v; cnt++; nn[i] = Math.min(nn[i] as number, v); nn[j] = Math.min(nn[j] as number, v); }
  return { meanPairwise: sum / cnt, minNearest: Math.min(...nn), nearDuplicates: nn.filter((v) => v < 2).length };
}
