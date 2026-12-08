import { cubicAt, type Vec } from './primitives';
import { openingGeometry, type OpeningGeometry } from './opening';
import type { EyeSpec } from '../../schema';

/**
 * ANGLE D'OUVERTURE D'UN CANTHUS (passe 32) : angle entre les deux bords libres, lu sur des cordes de `CANTHUS_CHORD_W × w` depuis le coin — la MÊME définition que la mesure sur les références
 * (`scripts/eye-refs/measure_canthi.py` : repères annotés à ≈ 0,1 w du coin sur chaque bord). Fonctions pures partagées par la recette des familles d'iris (`generation/eye-iris-families-photo2.ts`)
 * et par la vérification (`tests/eye-pass32.test.ts`). `roundnessForInnerAngle` INVERSE la géométrie réelle (aucune table recopiée) : l'angle croît avec `canthi.inner.roundness`.
 */
export const CANTHUS_CHORD_W = 0.1;

const chordEnd = (curve: (t: number) => Vec, corner: Vec, t0: number, t1: number, len: number): Vec => {
  // t0 : le coin ; t1 : l'autre extrémité. Dichotomie sur la distance au coin (monotone près du coin).
  let a = t0; let b = t0 + (t1 - t0) * 0.5;
  for (let i = 0; i < 40; i++) { const m = 0.5 * (a + b); const d = Math.hypot(curve(m).x - corner.x, curve(m).y - corner.y); if (d < len) a = m; else b = m; }
  return curve(0.5 * (a + b));
};

export function canthusAngleDeg(g: OpeningGeometry, side: 'inner' | 'outer'): number {
  const len = CANTHUS_CHORD_W * g.w;
  const up = (t: number): Vec => cubicAt(g.pi, g.u1, g.u2, g.po, t);   // haut : pi -> po
  const lo = (t: number): Vec => cubicAt(g.po, g.l1, g.l2, g.pi, t);   // bas : po -> pi
  const corner = side === 'inner' ? g.pi : g.po;
  const a = side === 'inner' ? chordEnd(up, corner, 0, 1, len) : chordEnd(up, corner, 1, 0, len);
  const b = side === 'inner' ? chordEnd(lo, corner, 1, 0, len) : chordEnd(lo, corner, 0, 1, len);
  const va = { x: a.x - corner.x, y: a.y - corner.y }; const vb = { x: b.x - corner.x, y: b.y - corner.y };
  return (Math.acos((va.x * vb.x + va.y * vb.y) / (Math.hypot(va.x, va.y) * Math.hypot(vb.x, vb.y))) * 180) / Math.PI;
}

/** Angle du canthus `side` pour un `roundness` donné de CE côté (0 = coin aigu, 1 = arrondi) : seule fonction qui fait varier `canthi.<side>.roundness` pour lire l'angle (inverse, plage, test). */
const angleAtRoundness = (shape: EyeSpec['shape'], canthi: EyeSpec['canthi'], side: 'inner' | 'outer', r: number): number =>
  canthusAngleDeg(openingGeometry(shape, { ...canthi, [side]: { ...canthi[side], roundness: r } }), side);

/** Plage d'angles ATTEIGNABLE par `canthi.<side>.roundness` sur CETTE forme : [angle à 0, angle à 1]. Une plage de moins de ~2° = angle fixé par la silhouette (chibi, angular, circle, triangle, diamond…). */
export function canthusAngleRange(shape: EyeSpec['shape'], canthi: EyeSpec['canthi'], side: 'inner' | 'outer'): readonly [number, number] {
  return [angleAtRoundness(shape, canthi, side, 0), angleAtRoundness(shape, canthi, side, 1)];
}

/** `canthi.<side>.roundness` (0 = coin aigu, 1 = arrondi) qui donne `targetDeg` au canthus `side` de CETTE forme (passe 34 : côté externe ajouté, même inversion) ; borné à [0, 1] quand la cible est hors de portée. */
export function roundnessForCanthusAngle(shape: EyeSpec['shape'], canthi: EyeSpec['canthi'], side: 'inner' | 'outer', targetDeg: number): number {
  const at = (r: number): number => angleAtRoundness(shape, canthi, side, r);
  let lo = 0; let hi = 1; if (targetDeg <= at(lo)) return 0; if (targetDeg >= at(hi)) return 1;
  for (let i = 0; i < 30; i++) { const m = 0.5 * (lo + hi); if (at(m) < targetDeg) lo = m; else hi = m; }
  return +(0.5 * (lo + hi)).toFixed(3);
}

/** Canthus interne : alias historique (passe 32) de `roundnessForCanthusAngle(…, 'inner', …)`. */
export const roundnessForInnerAngle = (shape: EyeSpec['shape'], canthi: EyeSpec['canthi'], targetDeg: number): number => roundnessForCanthusAngle(shape, canthi, 'inner', targetDeg);
