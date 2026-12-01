import { cubicAt, type Vec } from './primitives';
import { ribbonWidthFactor, type Jacobian } from './turn3d';

/**
 * Passe 25 — trait de paupière ANISOTROPE (EYE-01D/01E, « épaisseur du bord palpébral »). Un `stroke-width` SVG est isotrope À L'ÉCRAN : sous la matrice locale de la
 * rotation de tête (modèle `sphere`), la géométrie du bord est déjà tournée mais son épaisseur restait celle de face. Le trait est un ruban peint sur la paupière :
 * sa largeur mesurée perpendiculairement à la tangente tournée `t̂` vaut `w · ribbonWidthFactor(t̂, J)` (même formule que le liner et les cils, passe 24).
 * Un `stroke-width` constant ne peut pas porter une largeur qui varie le long de la courbe : le bord est donc dessiné comme un contour REMPLI (demi-largeur locale + bouts
 * arrondis, comme `stroke-linecap: round`). De face (`jac` nul ou identité) le rendu garde le trait historique : aucune sortie ne change.
 */
export const SAMPLES = 40;
/** Plancher du facteur d'épaisseur : un bord de paupière (ou un sourcil) vu presque de profil reste un trait fin lisible, il ne disparaît pas (comme `LASH_MIN_WIDTH` pour les cils). */
export const STROKE_MIN_FACTOR = 0.25;
export const strokeWidthFactor = (t: Vec, j: Jacobian | null): number => (j ? Math.max(STROKE_MIN_FACTOR, ribbonWidthFactor(t, j)) : 1);
const CAP_STEPS = 6;

/** Échantillonne une cubique en `n + 1` points régulièrement espacés en t. */
export const sampleCubic = (a: Vec, b: Vec, c: Vec, d: Vec, n: number = SAMPLES): Vec[] =>
  Array.from({ length: n + 1 }, (_, i) => cubicAt(a, b, c, d, i / n));

export interface LidRibbon {
  /** Contour fermé : côté gauche, bout arrondi final, côté droit (retour), bout arrondi initial. */
  readonly outline: Vec[];
  /** Largeur complète à chaque point de la ligne médiane (`w · facteur`), pour les mesures. */
  readonly widths: number[];
}

/** Ruban de largeur nominale `w` centré sur la polyligne `center`, élargi / aminci point par point par la matrice locale `jac`. */
export function lidStrokeRibbon(center: readonly Vec[], w: number, jac: Jacobian | null): LidRibbon {
  const n = center.length;
  const left: Vec[] = [];
  const right: Vec[] = [];
  const widths: number[] = [];
  const T: Vec[] = [];
  const N: Vec[] = [];
  for (let i = 0; i < n; i++) {
    const a = center[Math.max(0, i - 1)] as Vec;
    const b = center[Math.min(n - 1, i + 1)] as Vec;
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const t: Vec = { x: (b.x - a.x) / len, y: (b.y - a.y) / len };
    T.push(t);
    N.push({ x: t.y, y: -t.x });
    const full = w * strokeWidthFactor(t, jac);
    widths.push(full);
    const c = center[i] as Vec;
    const nv = N[i] as Vec;
    left.push({ x: c.x + (nv.x * full) / 2, y: c.y + (nv.y * full) / 2 });
    right.push({ x: c.x - (nv.x * full) / 2, y: c.y - (nv.y * full) / 2 });
  }
  const cap = (c: Vec, t: Vec, nv: Vec, half: number, sign: 1 | -1): Vec[] =>
    Array.from({ length: CAP_STEPS - 1 }, (_, k) => {
      const phi = (Math.PI * (k + 1)) / CAP_STEPS;
      return { x: c.x + sign * (nv.x * Math.cos(phi) * half) + sign * (t.x * Math.sin(phi) * half), y: c.y + sign * (nv.y * Math.cos(phi) * half) + sign * (t.y * Math.sin(phi) * half) };
    });
  // Bout final : de la gauche (+N) vers la droite (−N) en passant par l'avant (+T) ; bout initial : de la droite vers la gauche en passant par l'arrière.
  const endCap = cap(center[n - 1] as Vec, T[n - 1] as Vec, N[n - 1] as Vec, (widths[n - 1] as number) / 2, 1);
  const startCap = cap(center[0] as Vec, T[0] as Vec, N[0] as Vec, (widths[0] as number) / 2, -1);
  return { outline: [...left, ...endCap, ...right.reverse(), ...startCap], widths };
}
