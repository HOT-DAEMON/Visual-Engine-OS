import type { EyeSpec } from '../../schema';
import type { Frame, OpeningGeometry } from './opening';
import { lowerFrame } from './opening';
import { bulgeScale, compressionBulgeScale, sagScale } from './lid-tension';
import type { Vec } from './primitives';

/**
 * EYE-01C / EYE-01F — paupière INFÉRIEURE : bourrelet (gonflement) et pli inférieur segmenté, construits sur le bord libre RÉELLEMENT dessiné (`frames` : bord irrégulier, sinon enveloppe).
 *   bulge  : croissant entre le bord libre et une courbe décalée de `bulge × LOWER_BULGE_MAX × h` (en sinus : nul aux canthi, maximal au milieu) ;
 *   crease : arc décalé sous le bulge (distance + creux ∝ `curvature`), de t = CREASE_T0 à CREASE_T1, découpé en `segments` tronçons séparés par de petits vides.
 * La normale sortante du bord inférieur pointe vers le BAS : tout est du côté joue, jamais dans l'ouverture.
 */
export const LOWER_BULGE_MAX = 0.16;
/** Passe 40 : le pli inférieur court sur TOUTE la paupière, du canthus interne (t = 0) à l'externe (t = 1), au lieu de s'arrêter à 20 % et 88 % (0,2 / 0,88 avant) : il passe par le canthus externe et rejoint l'interne en suivant la courbure du bord libre. */
export const CREASE_T0 = 0.01;
export const CREASE_T1 = 0.99;
/** Plancher de la fraction de distance conservée aux extrémités : le pli converge vers le bord libre aux canthi (0 = il y toucherait, 1 = distance constante comme avant). */
export const CREASE_END_KEEP = 0.12;
/** Fraction (0–1) de la distance du pli au bord libre à l'abscisse normalisée `t` : s'amincit vers les deux canthi (loi en sinus, plancher `CREASE_END_KEEP`), 1 au milieu. */
export const creaseTaper = (t: number): number => CREASE_END_KEEP + (1 - CREASE_END_KEEP) * Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, t)))) ** 0.6;
const CREASE_GAP = 0.06;   // vide entre deux tronçons, en fraction de la course du pli
const CREASE_BASE = 0.05;  // distance du pli sous le bord libre (fraction de h), hors bulge
const CREASE_SAG = 0.08;   // creux supplémentaire maximal dû à `curvature` (fraction de h)

type LowerLidSpec = NonNullable<EyeSpec['lids']['lower']>;
export interface LowerLidGeometry {
  /** Contour fermé du bourrelet (bord libre → courbe décalée, retour), `null` si `bulge` ≈ 0. */
  readonly bulge: Vec[] | null;
  /** Hauteur maximale du bourrelet (unités locales). */
  readonly bulgeHeight: number;
  /** Tronçons du pli inférieur (polylignes, du canthus interne vers l'externe) ; vide si `crease` est `null`. */
  readonly creases: Vec[][];
}

/** `tension` (passe 29, `lids.tension.lower`) : contraction = bourrelet aplati et pli moins creusé ; relâchement = poche et pli plus creusé (`bulgeScale`, `sagScale`) ; 0 = neutre exact. */
export function lowerLidGeometry(g: OpeningGeometry, p: LowerLidSpec, frames?: { readonly lower: (t: number) => Frame }, tension = 0, compression = 0): LowerLidGeometry {
  const at = (t: number): Frame => (frames ? frames.lower(t) : lowerFrame(g, t));
  const N = 24;
  const bulgeHeight = p.bulge * LOWER_BULGE_MAX * g.h * bulgeScale(tension) * compressionBulgeScale(compression);
  // `t` est borné à [0, 1] : à u = 1 + ε l'arrondi flottant rendait sin(π·u) négatif, donc (négatif) ** 0,8 = NaN (bug trouvé par l'audit des paramètres, passe 25).
  const sine = (t: number): number => Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, t)))) ** 0.8;
  let bulge: Vec[] | null = null;
  if (bulgeHeight > g.h * 0.004) {
    const edge: Vec[] = []; const off: Vec[] = [];
    for (let i = 0; i <= N; i++) { const t = i / N; const f = at(t); edge.push(f.pos); off.push({ x: f.pos.x + f.N.x * bulgeHeight * sine(t), y: f.pos.y + f.N.y * bulgeHeight * sine(t) }); }
    bulge = [...edge, ...off.reverse()];
  }
  const creases: Vec[][] = [];
  if (p.crease) {
    const c = p.crease; const n = c.segments; const span = CREASE_T1 - CREASE_T0; const gap = n > 1 ? CREASE_GAP * span : 0; const seg = (span - gap * (n - 1)) / n;
    const dist = (t: number): number => creaseTaper(t) * (bulgeHeight * sine(t) + g.h * CREASE_BASE + g.h * CREASE_SAG * c.curvature * sagScale(tension) * sine((t - CREASE_T0) / span));
    for (let k = 0; k < n; k++) {
      const t0 = CREASE_T0 + k * (seg + gap); const line: Vec[] = [];
      for (let i = 0; i <= 12; i++) { const t = t0 + (seg * i) / 12; const f = at(t); const d = dist(t); line.push({ x: f.pos.x + f.N.x * d, y: f.pos.y + f.N.y * d }); }
      creases.push(line);
    }
  }
  return { bulge, bulgeHeight, creases };
}
