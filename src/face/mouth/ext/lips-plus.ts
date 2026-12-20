import type { Vec } from '../../../geometry/eye/primitives';
import type { MouthLips } from '../../../schema/face-mouth-ext';
import type { Poly } from '../../poly';

/**
 * Lèvres, 2e passe (docs/MOUTH-ENGINE-LIPS-2.md) : tension, lèvre inférieure par régions, transition vers les commissures. Fonctions pures, calculées d'après
 * `MouthLips` : `lips.ts` les compose avec l'anatomie de la 1re passe sans en changer le comportement quand tout est neutre.
 */
const bell = (u: number, k: number): number => Math.max(0, 1 - u * u) ** k;
const gauss = (x: number, s: number): number => Math.exp(-((x / s) ** 2));

/**
 * Effets de la TENSION τ ∈ [−1, 1] (musculaire : orbiculaire contracté ou relâché). Chaque coefficient est un facteur neutre en 0 :
 *  - `height` : décalage de la hauteur du vermillon (contracté → vermillon aminci, relâché → plus plein) ;
 *  - `border` / `furrowDepth` / `furrowLength` : bord plus net, sillons plus profonds et plus courts quand τ > 0 ;
 *  - `pinch` : pincement des commissures (s'ajoute à `commissure.pinch`, borné) ;
 *  - `sublabial` : contraction du mentonnier (reliefs sous-labiaux plus marqués, sillon plus creusé).
 */
export interface Tension { readonly height: number; readonly border: number; readonly furrowDepth: number; readonly furrowLength: number; readonly pinch: number; readonly sublabial: number }
export function tensionEffects(t: number): Tension {
  const pos = Math.max(0, t), neg = Math.max(0, -t);
  return { height: -0.22 * pos + 0.16 * neg, border: 1 + 0.5 * pos - 0.45 * neg, furrowDepth: 1 + 0.9 * pos - 0.6 * neg, furrowLength: 1 - 0.35 * pos + 0.25 * neg, pinch: 0.5 * pos - 0.25 * neg, sublabial: 1 + 0.7 * pos - 0.4 * neg };
}

/**
 * Décalage relatif du bord externe de la lèvre INFÉRIEURE d'après ses trois régions (centre, deux latérales de l'IMAGE) et l'asymétrie locale
 * `asym` (−1 : le côté gauche de l'image est plus plein et le droit plus mince … +1 : l'inverse). Neutre (0,5, 0,5, 0,5, 0) → 0 partout.
 */
export function lowerRegionOffset(ui: number, L: MouthLips): number {
  // Courbes larges et amplitude modérée : une lèvre inférieure est un volume lisse (σ 0,42), jamais une pointe ; la plage ±0,5 n'excède pas ±0,22 d'épaisseur.
  const R = L.lower, cw = gauss(ui, 0.42), lat = (ui < 0 ? R.lateralLeft : R.lateralRight) - 0.5;
  return 0.44 * ((R.center - 0.5) * cw + lat * (1 - cw) * bell(ui, 0.7)) + 0.3 * R.asym * -ui * bell(ui, 0.6);
}

/**
 * Région de TRANSITION vers les commissures : polygone entre le bord de la lèvre supérieure et celui de l'inférieure, sur la part externe de la bouche
 * (|u| de 1 − w à 1), où le vermillon s'amincit et fusionne. `w` = 0,1 + 0,28 · `transition`. Vide si `transition` = 0.
 */
export function transitionRegions(u: readonly number[], top: readonly Vec[], bot: readonly Vec[], w: number): { left: Poly; right: Poly } | null {
  if (w <= 0) return null;
  const k = 0.1 + 0.28 * w, n = u.length;
  const idx = u.map((x, i) => [x, i] as const);
  const L = idx.filter(([x]) => x <= -(1 - k)).map(([, i]) => i), R = idx.filter(([x]) => x >= 1 - k).map(([, i]) => i);
  const poly = (ii: number[]): Poly => (ii.length < 2 ? [] : [...ii.map((i) => top[Math.min(n - 1, i)] as Vec), ...ii.map((i) => bot[Math.min(n - 1, i)] as Vec).reverse()]);
  return { left: poly(L), right: poly(R) };
}

/** Éventail des sillons : décalage horizontal (px) du pied d'un sillon à l'abscisse relative `ui` ∈ [−1, 1], sur sa longueur `len` ; orientation −1 convergent, +1 divergent. */
export const furrowSlant = (ui: number, len: number, orientation: number): number => 0.5 * orientation * ui * len;
