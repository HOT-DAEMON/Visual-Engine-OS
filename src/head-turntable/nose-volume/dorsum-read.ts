import type { HeadTurnSpec } from '../types';
import { noseVolume } from './mesh';

/**
 * LECTURE DU DOS DE FACE (`docs/NOSE-P3-DORSUM.md`). De face, une bosse ou un creux de profil ne change pas le contour : un animateur les dit avec
 * l'ombre (elle naît au-dessus du relief et son bord le suit) et avec un reflet unique sur la crête. Ce module mesure ce relief sur le champ de
 * distance ; `cel.ts` (ombre) et `matter.ts` (reflet) lisent la MÊME mesure. Seuils : choix de dessin calibrés sur les 14 familles.
 */
export interface DorsumRead {
  /** Poids 0 … 1 du relief dominant (0 : arête droite, le dessin ne change pas). */
  readonly weight: number;
  /** Hauteur (repère tête) du relief dominant ; écart à la corde racine → supra-pointe (U, > 0 bosse, < 0 creux). */
  readonly y: number;
  readonly height: number;
  /** Demi-longueur (U) du relief : là où il dépasse 60 % de son sommet. */
  readonly half: number;
  /** Arête continue depuis le front (racine peu creusée, « grecque ») : 0 … 1. */
  readonly straight: number;
}

/** Part de l'arête où un relief est lu : au-dessus, c'est la racine ; au-dessous, la pointe. */
const FROM = 0.2, TO = 0.86, STEPS = 33;
/** Écart (U) sous lequel l'arête se lit droite, puis au-delà duquel le relief est pleinement dessiné. Le nez droit culmine à 0,007 U. */
export const RELIEF_LO = 0.011, RELIEF_HI = 0.024;
/** Poids à partir duquel l'ombre DOIT dire le relief (naissance au-dessus d'une bosse, au-dessous d'un creux). */
export const DRAWN_FROM = 0.6;
/** L'ombre ne naît jamais plus bas (part du trajet racine → pointe, elle deviendrait un moignon) : un creux situé au-delà n'est pas dit par sa naissance. */
export const DIP_MAX = 0.66;
/** Un creux au-delà de cette part de l'arête interdit la lecture « arête continue » ; plus haut, c'est la racine, propre au nez grec. */
const HOLLOW_FROM = 0.35;
/** Profondeur de racine : pleinement continue avec le front sous `SHALLOW_FULL`, plus du tout au-delà de `SHALLOW_NONE` (nez droit : 0,59 ; grec : 0,36). */
const SHALLOW_FULL = 0.34, SHALLOW_NONE = 0.46;

const smooth = (a: number, b: number, v: number): number => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const CACHE = new WeakMap<object, DorsumRead>();

export function dorsumRead(spec: HeadTurnSpec): DorsumRead {
  const built = noseVolume(spec), seen = CACHE.get(built);
  if (seen) return seen;
  const A = built.field.anchors, y0 = spec.nose.rootY, y1 = A.tip.y - A.tipRy, z0 = A.ridgeZ(y0), z1 = A.ridgeZ(y1);
  const ys: number[] = [], rel: number[] = [];
  for (let i = 0; i < STEPS; i++) {
    const t = FROM + ((TO - FROM) * i) / (STEPS - 1), y = y0 + (y1 - y0) * t;
    ys.push(y); rel.push(A.ridgeZ(y) - (z0 + (z1 - z0) * t));
  }
  let at = 0;
  for (let i = 1; i < STEPS; i++) if (Math.abs(rel[i]!) > Math.abs(rel[at]!)) at = i;
  const height = rel[at]!;
  let lo = at, hi = at;
  while (lo > 0 && rel[lo - 1]! / height > 0.6) lo--;
  while (hi < STEPS - 1 && rel[hi + 1]! / height > 0.6) hi++;
  const rootDepth = spec.nose.regions!.volume!.rootDepth;
  const weight = smooth(RELIEF_LO, RELIEF_HI, Math.abs(height)), hollow = height < 0 && (ys[at]! - y0) / (y1 - y0) > HOLLOW_FROM ? weight : 0;
  const out: DorsumRead = {
    weight, y: ys[at]!, height,
    half: Math.max(0.006, (ys[hi]! - ys[lo]!) / 2),
    // un dos en tremplin à racine peu creusée recevait la ligne continue du nez grec : un creux du dos l'exclut
    straight: (1 - smooth(SHALLOW_FULL, SHALLOW_NONE, rootDepth)) * (1 - hollow),
  };
  CACHE.set(built, out);
  return out;
}
