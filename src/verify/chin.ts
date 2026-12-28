import { faceLandmarks, type FaceLandmarks } from '../face';
import { chinForms, type ChinForms } from '../face/jaw/chin-forms';
import { axisAt, halfWidthAt } from '../face/outline';
import { applyStylization } from '../face/stylize';
import type { Vec } from '../geometry/eye/primitives';
import type { RandomFace } from '../generation/random-face';
import { toLab } from '../relief/oklab';
import { skinAppearance } from '../render/face/face';
import { CHIN_VALUE, chinTones } from '../render/face/chin/tones';
import type { FaceParams } from '../schema';
import { check, type Check } from './types';

/**
 * VÉRIFICATION DU MENTON SCULPTÉ (`chin.finish: 'sculpted'`), trois couches, mesurées sur les formes que le rendu peint (`face/jaw/chin-forms.ts`)
 * et sur les tons qu'il emploie (`render/face/chin/tones.ts`). Les contrôles AU PIXEL (volume lisible, réglages visibles) sont dans `chin-pixels.ts`.
 */
export const CHIN_LIMITS = {
  /** Débordement toléré d'une forme hors du contour de la tête (px à W = 300). */
  overflowPx: 1.5,
  /** Position du sillon entre le stomion et le bas du menton (le canon le place vers le tiers supérieur). */
  sulcusMin: 0.22,
  sulcusMax: 0.72,
  /** Demi-largeur de l'éminence rapportée à celle de la bouche. */
  padToMouthMin: 0.25,
  padToMouthMax: 1.5,
  /** Déviation latérale du menton, fraction de W. */
  shiftMax: 0.065,
  /** Profondeur du double menton, fraction de H. */
  foldMax: 0.08,
  /** Largeur sous le gonion rapportée à la largeur au gonion (au-delà : mâchoire « en oreilles »). */
  gonialFlare: 1.04,
} as const;

export interface ChinContext {
  readonly params: FaceParams;
  readonly lm: FaceLandmarks;
  readonly forms: ChinForms;
  readonly skin: string;
}

/** Même géométrie que le rendu : paramètres stylisés, repères, formes. */
export function chinContext(face: RandomFace): ChinContext {
  const params = applyStylization(face.params);
  const lm = faceLandmarks(params, face.width, face.height);
  const skin = (face.objects[0] as { material: { color: string } }).material.color;
  return { params, lm, forms: chinForms(params, lm), skin };
}

/** Dépassement maximal (px) d'un ensemble de points hors du contour de la tête (ligne médiane déviée comprise). */
export function chinOverflow(lm: FaceLandmarks, points: readonly Vec[]): number {
  const o = lm.outline;
  let worst = 0;
  for (const q of points) worst = Math.max(worst, q.y > o.bottomY ? q.y - o.bottomY : Math.abs(q.x - axisAt(o, q.y)) - halfWidthAt(o, q.y));
  return worst;
}

export function chinGeometryChecks(c: ChinContext): Check[] {
  const { forms: f, lm } = c;
  const inside = [...f.sulcus, ...f.sublip, ...f.pad, ...f.groove, ...f.cleft, ...f.prejowl.left, ...f.prejowl.right, ...f.pits.map((q) => q.c)];
  const all = [...inside, ...f.under, ...f.cast, ...(f.fold?.shape ?? [])];
  const o = lm.outline;
  const out = [
    check('geometry', 'chin-forms-finite', '==', all.filter((q) => !Number.isFinite(q.x) || !Number.isFinite(q.y)).length, 0, 'une forme du menton contient un nombre invalide'),
    check('geometry', 'chin-forms-inside-head', '<=', chinOverflow(lm, inside), CHIN_LIMITS.overflowPx * (lm.W / 300), 'une forme peinte du menton sort du contour de la tête'),
    check('geometry', 'chin-axis-bounded', '<=', Math.abs(o.shift?.dx ?? 0) / lm.W, CHIN_LIMITS.shiftMax, 'menton dévié au-delà du plausible'),
  ];
  if (f.fold) {
    // Le pli ne remonte jamais au-dessus du contour : à chaque abscisse il pend SOUS la mâchoire.
    const above = f.fold.edge.filter((q) => q.y < o.bottomY && Math.abs(q.x - axisAt(o, q.y)) < halfWidthAt(o, q.y) - 1).length;
    out.push(check('geometry', 'chin-fold-hangs-below-jaw', '==', above, 0, 'le double menton remonte à l’intérieur du visage'));
  }
  return out;
}

export function chinAnatomyChecks(c: ChinContext): Check[] {
  const { forms: f, lm } = c;
  const o = lm.outline;
  const mid = f.sulcus[Math.floor(f.sulcus.length / 2)] as Vec;
  const ratio = (mid.y - lm.mouthY) / Math.max(1e-6, o.bottomY - lm.mouthY);
  const ends = Math.min((f.sulcus[0] as Vec).y, (f.sulcus[f.sulcus.length - 1] as Vec).y);
  let flare = 0;
  for (let i = 0; i <= 10; i++) flare = Math.max(flare, halfWidthAt(o, lm.jaw.gonion.y + (0.01 * i) * lm.H));
  return [
    check('anatomy', 'chin-sulcus-below-lip', '>=', mid.y - lm.lips.bottomY, 0, 'le sillon mentolabial passe sur la lèvre'),
    check('anatomy', 'chin-sulcus-proportion', '>=', Math.min(ratio - CHIN_LIMITS.sulcusMin, CHIN_LIMITS.sulcusMax - ratio), 0, 'le sillon est trop près de la bouche ou du bas du menton', 'warn'),
    check('anatomy', 'chin-sulcus-wraps-pad', '>=', ends - mid.y, 0, 'le sillon mentolabial doit coiffer la houppe (en ∩), pas sourire'),
    check('anatomy', 'chin-pad-below-sulcus', '>=', f.padC.y - mid.y, 0, 'la houppe du menton est au-dessus de son sillon'),
    check('anatomy', 'chin-pad-to-mouth', '>=', Math.min(f.padRx / lm.lips.half - CHIN_LIMITS.padToMouthMin, CHIN_LIMITS.padToMouthMax - f.padRx / lm.lips.half), 0, 'houppe disproportionnée face à la bouche', 'warn'),
    check('anatomy', 'chin-fold-depth', '<=', (f.fold?.depth ?? 0) / lm.H, CHIN_LIMITS.foldMax, 'double menton plus profond que le plausible'),
    check('anatomy', 'chin-fold-above-neck-base', '<=', o.bottomY + (f.fold?.depth ?? 0), lm.neck.bottomY, 'le double menton descend sous la base du cou'),
    check('anatomy', 'jaw-gonial-flare', '<=', flare / Math.max(1e-6, lm.jaw.gonion.x), CHIN_LIMITS.gonialFlare, 'l’angle de la mâchoire s’évase en « oreilles »', 'warn'),
  ];
}

/** Style : la forme se lit par la VALEUR (écarts de clarté tenus), sans noir pur ni reflet brûlé ; en cel, aucun flou dans le calque du menton. */
export function chinStyleChecks(c: ChinContext): Check[] {
  const t = chinTones(c.skin, skinAppearance(c.skin, c.params));
  const L = (hex: string): number => toLab(hex).L;
  const skin = L(c.skin);
  const eps = 0.006; // arrondi hexadécimal
  return [
    check('style', 'chin-value-shade', '>=', skin - L(t.shade), Math.min(CHIN_VALUE.shade, skin - 0.05) - eps, 'ombre du menton de même valeur que la peau'),
    check('style', 'chin-value-deep', '>=', skin - L(t.deep), Math.min(CHIN_VALUE.deep, skin - 0.05) - eps, 'pli du menton illisible'),
    check('style', 'chin-value-light', '>=', L(t.light) - skin, Math.min(CHIN_VALUE.light, 0.97 - skin) - eps, 'reflet du menton illisible'),
    check('style', 'chin-no-pure-black', '>=', L(t.ink), 0.035, 'trait du menton noir pur'),
  ];
}

/** Les trois couches ; liste vide si le menton n'est pas sculpté. */
export function checkChin(face: RandomFace): Check[] {
  if (face.params.chin.finish !== 'sculpted') return [];
  const c = chinContext(face);
  return [...chinGeometryChecks(c), ...chinAnatomyChecks(c), ...chinStyleChecks(c)];
}
