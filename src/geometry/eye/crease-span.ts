import { cubicAt, type Cubic, type Vec } from './primitives';
import type { OpeningGeometry } from './opening';
import type { EyeSpec } from '../../schema';

/**
 * EYE-01F (passe 29) — LONGUEUR et CONTINUITÉ du pli palpébral supérieur. Le pli est la cubique de `creaseCurve` ; `span` en garde la part EXTERNE (le pli naît de la peau vers le canthus interne : il est
 * le plus lisible côté externe), `continuity` la découpe en jusqu'à 4 tronçons. COUPLAGE avec le pli épicanthique : le tracé ne démarre jamais sous le recouvrement (`cover`), comme le bord libre et les cils.
 * `span` = 1 et `continuity` = 1 : aucun traitement (l'appelant garde le tracé historique).
 */
export const CREASE_MAX_PIECES = 4;
const GAP = 0.07;   // vide entre deux tronçons, en fraction de la longueur gardée, à continuité 0

type CreaseSpec = EyeSpec['lids']['crease'];
export const creaseIsWhole = (c: Pick<CreaseSpec, 'span' | 'continuity'>): boolean => c.span >= 0.999 && c.continuity >= 0.999;

/** Sous-courbe [t0, t1] d'une cubique (subdivision de De Casteljau, deux coupes). */
export function subCubic(c: Cubic, t0: number, t1: number): Cubic {
  const cut = (k: Cubic, t: number): [Cubic, Cubic] => {
    const l = (a: Vec, b: Vec): Vec => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    const ab = l(k.p0, k.p1); const bc = l(k.p1, k.p2); const cd = l(k.p2, k.p3); const abc = l(ab, bc); const bcd = l(bc, cd); const m = l(abc, bcd);
    return [{ p0: k.p0, p1: ab, p2: abc, p3: m }, { p0: m, p1: bcd, p2: cd, p3: k.p3 }];
  };
  const right = t0 > 0 ? cut(c, t0)[1] : c;
  const u = t0 > 0 ? (t1 - t0) / (1 - t0) : t1;
  return u < 1 ? cut(right, u)[0] : right;
}

/** Premier t (pas 1/64) où le pli a quitté le recouvrement épicanthique : (x − pi.x) × s ≥ cover. 0 sans pli épicanthique. */
export function creaseClearOfFold(g: OpeningGeometry, crease: Cubic, cover: number): number {
  if (cover <= 0) return 0;
  for (let k = 0; k <= 64; k++) if ((cubicAt(crease.p0, crease.p1, crease.p2, crease.p3, k / 64).x - g.pi.x) * g.s >= cover) return k / 64;
  return 1;
}

export interface CreasePiece { readonly t0: number; readonly t1: number; readonly curve: Cubic }
export interface CreaseSpanGeometry {
  /** Début effectif du pli gardé (1 − span, repoussé par le recouvrement épicanthique) ; fin = 1. */
  readonly t0: number;
  readonly pieces: CreasePiece[];
  /** Part de la longueur (en t) réellement tracée : somme des tronçons. */
  readonly drawn: number;
}

export function creaseSpanGeometry(g: OpeningGeometry, crease: Cubic, spec: Pick<CreaseSpec, 'span' | 'continuity'>, foldCover = 0): CreaseSpanGeometry {
  const t0 = Math.min(0.95, Math.max(1 - spec.span, creaseClearOfFold(g, crease, foldCover)));
  const n = 1 + Math.round((1 - spec.continuity) * (CREASE_MAX_PIECES - 1));
  const span = 1 - t0; const gap = n > 1 ? GAP * span * (1 - spec.continuity * 0.5) : 0; const seg = (span - gap * (n - 1)) / n;
  const pieces: CreasePiece[] = [];
  for (let k = 0; k < n; k++) { const a = t0 + k * (seg + gap); const b = a + seg; pieces.push({ t0: a, t1: b, curve: subCubic(crease, a, b) }); }
  return { t0, pieces, drawn: pieces.reduce((s, p) => s + (p.t1 - p.t0), 0) };
}
