import { gbufferOf } from '../body/volume/pixel';
import type { VCheck } from './volume';

/**
 * Itération 22 : os visible à travers la coque du tronc, mesuré dans le G-BUFFER (premier plan de chaque pixel) et non sur la couleur du rendu. Le détecteur d'éclats de l'itération 21 (`body-21.ts`) seuillait la luminance (170) : calé sur le
 * corps quasi blanc de l'hôte 7, il devenait faux positif dès que la teinte de couture était la vraie nuque (reflet de 16 px) et aveugle sur les peaux foncées (hôtes 3 et 11, luminance < 170). Le G-buffer ne dépend d'aucune couleur.
 * Mesure : pixels dont le volume visible est `clavicle.L` ou `clavicle.R`, à `heightPx` = 1400 (le nombre de pixels dépend de la résolution : seuil donné à cette résolution).
 */
export const CLAVICLE_EXPOSED_MAX_PX = 50, CLAVICLE_EXPOSURE_HEIGHT_PX = 1400;
export interface ClavicleExposure { readonly left: number; readonly right: number; readonly max: number }
export function clavicleExposure(set: Parameters<typeof gbufferOf>[0], camera: unknown, skin: string): ClavicleExposure {
  const g = gbufferOf(set, { skin, heightPx: CLAVICLE_EXPOSURE_HEIGHT_PX, camera, uid: 'ce', skinAnchor: true } as never);
  let left = 0, right = 0;
  for (let k = 0; k < g.id.length; k++) { const id = g.id[k]!; if (id < 0) continue; const nm = g.ids[id]; if (nm === 'clavicle.L') left++; else if (nm === 'clavicle.R') right++; }
  return { left, right, max: Math.max(left, right) };
}
export function clavicleChecks(e: ClavicleExposure): VCheck[] {
  return [{ id: 'body.geo.no-exposed-clavicle', layer: 'geometry', ok: e.max <= CLAVICLE_EXPOSED_MAX_PX, detail: `clavicule visible de dos : gauche ${e.left} px, droite ${e.right} px (seuil ${CLAVICLE_EXPOSED_MAX_PX} px à ${CLAVICLE_EXPOSURE_HEIGHT_PX} px de haut)` }];
}
