import type { BackFigureProbe } from './body-11-head';
import type { VCheck } from './volume';

const chk = (id: string, layer: VCheck['layer'], ok: boolean, detail: string): VCheck => ({ id, layer, ok, detail });
const isFg = (p: BackFigureProbe, x: number, y: number): boolean => { const i = 4 * (y * p.img.w + x), d = p.img.rgba; return Math.abs(d[i]! - p.bg[0]) + Math.abs(d[i + 1]! - p.bg[1]) + Math.abs(d[i + 2]! - p.bg[2]) > 30; };
const widthAt = (p: BackFigureProbe, y: number): number => { let a = -1, b = -1; for (let x = 0; x < p.img.w; x++) if (isFg(p, x, y)) { if (a < 0) a = x; b = x; } return a < 0 ? 0 : b - a + 1; };

export interface CollarMeasure { readonly neckW: number; readonly pinch: number; readonly step: number; readonly reachU: number }
/**
 * Silhouette du raccord cou → épaules, vue de dos (itération 12), sur la figure rendue. On suit la largeur ligne par ligne sous la coupe de la tête, jusqu'à 60 unités de scène :
 *  – `pinch` : plus grand RECUL de la largeur par rapport au maximum déjà atteint, en fraction de la largeur du cou (la silhouette doit s'élargir sans jamais se resserrer entre le cou et l'épaule) ;
 *  – `step` : plus grand SAUT de largeur d'une ligne de pixels à la suivante (0,33 unité à 3 px/unité : une pente d'épaule, même raide, avance de quelques pixels par ligne ; une marche saute d'un coup), en fraction de la largeur du cou (une marche verticale entre le cou et la peau du tronc se lit comme un col posé sur le cou).
 */
export function collarMeasure(p: BackFigureProbe): CollarMeasure {
  const ppu = p.pxPerUnit, rc = Math.round((p.clipY - p.originY) * ppu), y0 = rc + Math.round(6 * ppu), y1 = Math.min(p.img.h - 1, rc + Math.round(60 * ppu)), dy = Math.max(1, Math.round(ppu / 3)); // Itération 21 : le saut est lu sur 0,33 unité de scène quelle que soit la résolution (à 3 px/unité : 1 rangée, comme avant)
  const w: number[] = []; for (let y = y0; y <= y1; y++) w.push(widthAt(p, y));
  const neckW = w[0] ?? 0; let mx = 0, pinch = 0, step = 0, reach = 0;
  for (let i = 0; i < w.length; i++) { mx = Math.max(mx, w[i]!); pinch = Math.max(pinch, mx - w[i]!); if (i + dy < w.length) step = Math.max(step, w[i + dy]! - w[i]!); if (w[i]! >= 1.5 * neckW && !reach) reach = i / ppu + 6; }
  return { neckW, pinch: neckW ? pinch / neckW : 0, step: neckW ? step / neckW : 0, reachU: reach };
}
/** Seuils posés sur 13 archétypes × 2 géométries (scripts/body-12/collar-calib.ts) : pincement ancien 15,1–15,9 % (baby, toddler) contre ≤ 3,6 % ; marche ancienne 9,4–11,5 % (12 archétypes sur 13) contre 4,3–7,2 % neuve. Marges : 1,3 point côté neuf, 0,9 côté ancien (marche) ; veryMuscular (7,2 % dans les deux géométries) n'est pas discriminé. */
export const COLLAR_PINCH_MAX = 0.08, COLLAR_STEP_MAX = 0.085;
export function collarChecks(p: BackFigureProbe): VCheck[] {
  const m = collarMeasure(p);
  return [
    chk('neck.geo.shoulder-no-pinch', 'geometry', m.pinch <= COLLAR_PINCH_MAX, `recul maximal de la largeur sous la coupe : ${(100 * m.pinch).toFixed(1)} % de la largeur du cou (≤ ${100 * COLLAR_PINCH_MAX} % : la silhouette ne se resserre pas entre le cou et l'épaule)`),
    chk('neck.sty.no-collar-step', 'style', m.step <= COLLAR_STEP_MAX, `saut maximal de largeur d'une ligne à l'autre : ${(100 * m.step).toFixed(1)} % de la largeur du cou (≤ ${100 * COLLAR_STEP_MAX} % : pas de marche entre le cou et le tronc)`),
  ];
}
/**
 * Début de l'élargissement du cou de dos : distance (unités de scène) sous la coupe où la largeur atteint (1 + `t`) fois celle du cou. À `t` = 0,25 les 13 archétypes donnent 36,7–37,3 u : le cou est celui de l'HÔTE, identique par construction.
 * (Le seuil 0,5 de `scripts/body-11/neck-len.ts` mesure surtout la raideur de la pente d'épaule : il faisait paraître le cou des enfants plus long.)
 */
export function neckOnsetU(p: BackFigureProbe, t: number): number {
  const ppu = p.pxPerUnit, rc = Math.round((p.clipY - p.originY) * ppu), nw = widthAt(p, rc + Math.round(6 * ppu)); let y = rc + Math.round(6 * ppu);
  while (y < p.img.h - 1 && widthAt(p, y) < (1 + t) * nw) y++;
  return (y - rc) / ppu;
}
