import type { FaceLandmarks, RibbonProfile } from '../ribbon';
import { FACE01 } from '../ribbon-verify';
import type { ST } from './mask';

/**
 * ANCRAGE : passe d'un repère source au repère (s, t) de `mask.ts`. Deux sources, deux ancrages, même résultat :
 *  - référence extraite : (u, v) = repère de tête de la cellule (origine = iris proche, v vers le bas), t = (v − crownV) / (chinV − crownV), s = (u − axisU) / (chinV − crownV) ;
 *  - coiffure générée : repère du moteur (x = axe du visage, y vers le bas, sommet à y = −ry, menton à y = chinY) : t = (y + ry) / (chinY + ry), s = x / (chinY + ry).
 * Un repère ABSENT (pas de visage, pas de crâne mesuré) n'est jamais inventé : l'ancrage vaut `null` et les axes qui en dépendent sont `unknown` (voir `needs` dans axes.ts).
 */
export interface Anchor { readonly s: (u: number) => number; readonly t: (v: number) => number; readonly unit: number; readonly known: { readonly crown: boolean; readonly chin: boolean; readonly axis: boolean } }

export function anchorOfProfile(P: RibbonProfile, axisU: number | null): Anchor {
  const lm: FaceLandmarks = P.landmarks ?? FACE01; const unit = lm.chinV - lm.crownV;
  const axis = axisU ?? 0;
  return { s: (u) => (u - axis) / unit, t: (v) => (v - lm.crownV) / unit, unit, known: { crown: P.landmarks !== undefined, chin: P.landmarks !== undefined, axis: axisU !== null } };
}

export function anchorOfHead(ry: number, chinY: number): Anchor {
  const unit = chinY + ry;
  return { s: (x) => x / unit, t: (y) => (y + ry) / unit, unit, known: { crown: true, chin: true, axis: true } };
}

/** Anneau (u, v) → (s, t). */
export const ringToST = (a: Anchor, ring: readonly (readonly [number, number])[]): ST[] => ring.map((p) => [a.s(p[0]), a.t(p[1])] as const);
