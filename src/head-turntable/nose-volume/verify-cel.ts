import { PART } from '../mesh';
import { buildParts } from '../parts';
import { rasterize } from '../raster';
import { defaultFrame } from '../render';
import { withRig } from '../roll';
import type { HeadTurnSpec } from '../types';
import { noseCel } from './cel';
import { lightOf, LIT_PATTERN } from './verify-lit';
import { check, type Check } from '../verify-types';
import { viewFacts } from './verify-views';

/**
 * PROPRETÉ DE L'OMBRE DESSINÉE (`docs/NOSE-CEL-SHADOW.md`) : l'ombre doit se lire en quelques FORMES. La mesure est la longueur des bords de ton
 * à l'intérieur du nez, rapportée à la racine de sa surface (`edge` de `viewFacts`), en moyenne sur trois vues : des taches et des tons empilés
 * l'allongent. Seuil de style calibré sur `droit`, `epate`, `fin`, `aquilin` (dessiné 4,0 à 6,4 ; calculé 6,1 à 10,1), pas une norme.
 */
export const CEL_VIEWS = [0, 35, -35] as const;
export const CEL_EDGE_MAX = 7;

export function noseCelCheck(s: HeadTurnSpec): Check {
  const value = CEL_VIEWS.reduce<number>((sum, yaw) => sum + viewFacts(s, yaw, 0).edge, 0) / CEL_VIEWS.length;
  return check('style', 'vol.nose.cel-edges', 'Ombre dessinée : bords de ton à l’intérieur du nez (moyenne de trois vues ; des taches les allongent)', value, 0, CEL_EDGE_MAX);
}

/** Vues (lacet, tangage) où l'on compte les taches : face, trois quarts des deux côtés, contre-plongée. */
export const ISLAND_VIEWS = [[0, 0], [30, 0], [-30, 0], [0, 35]] as const;
/** Calibré sur les 14 familles (graine 102) : 0 à 0,9 %. */
export const ISLAND_MAX = 0.02;

/** Part de l'ombre dessinée qui n'appartient PAS à ses deux plus grandes formes (le plan latéral et le plan de base) : des taches détachées. */
export function shadowScatter(s: HeadTurnSpec, yaw: number, pitch: number): number {
  const view = withRig({ yaw, pitch, roll: 0 }, s), g = rasterize(buildParts(s), view, defaultFrame(1800)), L = lightOf(LIT_PATTERN), cel = noseCel(s, { yaw, pitch, roll: 0 }, L);
  if (!cel) return NaN;
  const on = new Uint8Array(g.id.length);
  for (let k = 0; k < on.length; k++) {
    if (g.id[k] !== PART.nose) continue;
    const p = { x: g.P[3 * k]!, y: g.P[3 * k + 1]!, z: g.P[3 * k + 2]! };
    // la narine dessinée fait partie de la forme sombre : l'exclure coupait en deux une ombre que l'œil voit d'un seul tenant
    if (g.uv[2 * k]! > 0.02 || cel.covers(p) && cel.lit(p) < 0.5) on[k] = 1;
  }
  return scatterOf(on, g.w);
}

/** Part des pixels allumés hors des deux plus grandes composantes (voisinage à 8). Consomme le masque. */
export function scatterOf(on: Uint8Array, w: number): number {
  const sizes: number[] = [];
  for (let start = 0; start < on.length; start++) {
    if (on[start] !== 1) continue;
    const part = [start]; on[start] = 2;
    for (let i = 0; i < part.length; i++) for (const d of [-w - 1, -w, -w + 1, -1, 1, w - 1, w, w + 1]) if (on[part[i]! + d] === 1) { on[part[i]! + d] = 2; part.push(part[i]! + d); }
    sizes.push(part.length);
  }
  const total = sizes.reduce((a, b) => a + b, 0), top = sizes.sort((a, b) => b - a).slice(0, 2).reduce((a, b) => a + b, 0);
  return total ? (total - top) / total : 0;
}

export function noseCelIslands(s: HeadTurnSpec): Check {
  const value = Math.max(...ISLAND_VIEWS.map(([yaw, pitch]) => shadowScatter(s, yaw, pitch)));
  return check('style', 'vol.nose.cel-islands', 'Ombre dessinée : part en taches détachées des deux formes principales (vue la pire)', value, 0, ISLAND_MAX);
}
