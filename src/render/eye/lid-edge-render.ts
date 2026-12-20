import { el } from '../../core/svg';
import { lidStrokeRibbon, strokeWidthFactor, type Jacobian, type Vec } from '../../geometry/eye';
import type { EyeSpec } from '../../schema';
import { smoothClosed } from './helpers';

/**
 * EYE-01D / 01E (passe 29) — BORDS libres des paupières : netteté du bord supérieur (`lids.edge.upperSharpness`), profil du bord inférieur (`lowerProfile`) et contraste (`lowerContrast`).
 * Aucun filtre : l'estompage est fait de traits translucides plus larges (comme le pli inférieur), le profil d'un ruban rempli dont la largeur suit le tarse.
 * `lids.edge: null` ou valeurs par défaut (1, 0, 0,55) : aucun octet de plus, le contraste 0,55 est l'opacité historique du bord inférieur.
 */
export const EDGE_DEFAULTS = { upperSharpness: 1, lowerProfile: 0, lowerContrast: 0.55, upperTaper: 0, innerClear: 0, tarsalPeak: 0 } as const;
export const edgeSpecOf = (eye: EyeSpec): { readonly upperSharpness: number; readonly lowerProfile: number; readonly lowerContrast: number; readonly upperTaper: number; readonly innerClear: number; readonly tarsalPeak: number } => eye.lids.edge ?? EDGE_DEFAULTS;
/** Opacité du trait net quand le bord s'estompe (`upperSharpness` < 1) : jusqu'à −35 %. */
export const upperCoreOpacity = (sharp: number): number => 1 - 0.35 * (1 - sharp);
/** Épaisseur d'un halo (en multiples de l'épaisseur du bord) : [largeur, opacité] — trois couches (moins de bandes visibles), d'autant plus larges et visibles que le bord est flou. */
export const upperHaloLayers = (sharp: number): readonly (readonly [number, number])[] => [[1 + 2.4 * (1 - sharp), 0.1 * (1 - sharp)], [1 + 1.6 * (1 - sharp), 0.14 * (1 - sharp)], [1 + 0.8 * (1 - sharp), 0.2 * (1 - sharp)]];
/** Profil du tarse inférieur : croît vers le tiers externe (u = 0 canthus interne, 1 externe), nul aux canthi. */
export const lowerProfileAt = (u: number): number => Math.sin(Math.PI * Math.min(1, Math.max(0, u)) ** 1.3) ** 1.1;
/** Largeur du bord inférieur au point u : `th × 0,35 × (1 + 2,2 × profile × profil(u))`. */
export const lowerEdgeWidth = (th: number, profile: number, u: number): number => th * 0.35 * (1 + 2.2 * profile * lowerProfileAt(u));

/** Passe 48 — part de la longueur du bord, depuis le canthus interne, sur laquelle `innerClear` amincit le trait (le reste garde l'épaisseur pleine). */
export const INNER_CLEAR_SPAN = 0.38;
/** Passe 48 — part du bord retranchée au bout interne à `innerClear` = 1 (le trait s'arrête avant le coin : la caroncule n'est plus recouverte). */
export const INNER_CLEAR_TRIM = 0.06;
/** Passe 48 — position (0 = interne, 1 = externe) et largeur du renflement du tarse supérieur, gain maximal (+50 %). */
export const TARSAL_PEAK_AT = 0.64; export const TARSAL_PEAK_SPAN = 0.22; export const TARSAL_PEAK_GAIN = 0.5;
const smooth01 = (t: number): number => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };
/** Facteur d'épaisseur de la passe 48 (1 si `clear` et `peak` sont nuls) : amincissement progressif vers le canthus interne × renflement du tarse vers le tiers externe. */
export const upperProfile48 = (u: number, clear: number, peak: number): number =>
  (1 - 0.9 * clear * (1 - smooth01(u / INNER_CLEAR_SPAN))) * (1 + TARSAL_PEAK_GAIN * peak * Math.exp(-(((u - TARSAL_PEAK_AT) / TARSAL_PEAK_SPAN) ** 2)));

/** Épaisseur du bord supérieur au point u (0 = canthus interne, 1 = externe) : `th` au milieu, `th × (1 − 0,85 × taper)` aux canthi (profil en sin^0,6, lisse et symétrique) ; passe 48 : × `upperProfile48` (`innerClear`, `tarsalPeak`). */
export const upperEdgeWidth = (th: number, taper: number, u: number, clear = 0, peak = 0): number =>
  th * (1 - 0.85 * taper * (1 - Math.sin(Math.PI * Math.min(1, Math.max(0, u))) ** 0.6)) * (clear > 0 || peak > 0 ? upperProfile48(u, clear, peak) : 1);

/** Contour fermé du bord supérieur (`upperPts` va du canthus interne vers l'externe) : la ligne médiane est coupée de `INNER_CLEAR_TRIM × clear` au bout interne, la largeur suit `upperEdgeWidth` × l'anisotropie de la matrice locale `jac`. */
export function upperRibbonOutline(upperPts: readonly Vec[], th: number, taper: number, clear: number, peak: number, jac: Jacobian | null): Vec[] {
  const n = upperPts.length; const left: Vec[] = []; const right: Vec[] = []; const trim = INNER_CLEAR_TRIM * clear;
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1); if (u < trim - 1e-9) continue;
    const a = upperPts[Math.max(0, i - 1)] as Vec; const b = upperPts[Math.min(n - 1, i + 1)] as Vec; const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const T = { x: (b.x - a.x) / len, y: (b.y - a.y) / len }; const half = (upperEdgeWidth(th, taper, u, clear, peak) * strokeWidthFactor(T, jac)) / 2; const p = upperPts[i] as Vec;
    left.push({ x: p.x - T.y * half, y: p.y + T.x * half }); right.push({ x: p.x + T.y * half, y: p.y - T.x * half });
  }
  return [...left, ...right.reverse()];
}

/** Ruban du bord supérieur convergeant vers les canthi (`upperPts` va du canthus interne vers l'externe) ; `null` si `taper`, `clear` et `peak` ≈ 0 (trait historique à épaisseur constante). */
export function upperTaperRibbon(upperPts: readonly Vec[], th: number, taper: number, lidColor: string, opacity: number | null, jac: Jacobian | null, clear = 0, peak = 0): string | null {
  if (taper <= 0.005 && clear <= 0.005 && peak <= 0.005) return null;
  return el('path', { d: smoothClosed(upperRibbonOutline(upperPts, th, taper, clear, peak, jac)), fill: lidColor, ...(opacity === null ? {} : { 'fill-opacity': +opacity.toFixed(3) }) });
}

export function upperEdgeHalo(upperD: string, upperPts: readonly Vec[], th: number, sharp: number, lidColor: string, jac: Jacobian | null, clear = 0, peak = 0): string[] {
  if (sharp >= 0.999) return [];
  // passe 48 : le halo suit le profil du trait (sinon il recouvrirait de nouveau le coin que `innerClear` dégage) ; sans `clear` ni `peak` : octet pour octet l'ancien tracé
  if (clear > 0.005 || peak > 0.005) return upperHaloLayers(sharp).map(([k, a]) => el('path', { d: smoothClosed(upperRibbonOutline(upperPts, th * k, 0, clear, peak, jac)), fill: lidColor, 'fill-opacity': +a.toFixed(3) }));
  return upperHaloLayers(sharp).map(([k, a]) => (jac
    ? el('path', { d: smoothClosed(lidStrokeRibbon(upperPts, th * k, jac).outline), fill: lidColor, 'fill-opacity': +a.toFixed(3) })
    : el('path', { d: upperD, fill: 'none', stroke: lidColor, 'stroke-width': th * k, 'stroke-opacity': +a.toFixed(3), 'stroke-linecap': 'round' })));
}

/** Ruban de profil du bord inférieur (`lowerPts` va du canthus EXTERNE vers l'interne, comme le trait historique) ; `null` si `profile` ≈ 0. */
export function lowerProfileRibbon(lowerPts: readonly Vec[], th: number, profile: number, lidColor: string, opacity: number, jac: Jacobian | null): string | null {
  if (profile <= 0.005) return null;
  const n = lowerPts.length; const left: Vec[] = []; const right: Vec[] = [];
  for (let i = 0; i < n; i++) {
    const a = lowerPts[Math.max(0, i - 1)] as Vec; const b = lowerPts[Math.min(n - 1, i + 1)] as Vec; const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const T = { x: (b.x - a.x) / len, y: (b.y - a.y) / len }; const u = 1 - i / (n - 1);
    const half = (lowerEdgeWidth(th, profile, u) * strokeWidthFactor(T, jac)) / 2; const p = lowerPts[i] as Vec;
    left.push({ x: p.x - T.y * half, y: p.y + T.x * half }); right.push({ x: p.x + T.y * half, y: p.y - T.x * half });
  }
  return el('path', { d: smoothClosed([...left, ...right.reverse()]), fill: lidColor, 'fill-opacity': +opacity.toFixed(3) });
}
