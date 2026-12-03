/**
 * Itération 18 : couche de vérification de GÉOMÉTRIE — la tête et le corps d'une figure composée regardent-ils du même côté de l'image ?
 * Les deux directions viennent des deux moteurs eux-mêmes (pas d'une constante recopiée) : l'avant de la tête 3D passe par `toCam` (`head-turntable/math.ts`), l'avant du corps par `toView` (`body/volume/camera.ts`).
 * Limite : contrôle de la matrice de rotation, pas de la tête rendue (aucune détection du nez sur l'image) ; la preuve sur image est la planche `artefacts/body-18/01`.
 */
import { toView } from '../body/volume/camera';
import { p3 } from '../body/volume/vec3';
import { toCam, v3 } from '../head-turntable/math';

/** Sinus minimal en deçà duquel les deux avants pointent vers le spectateur ou à l'opposé : aucun sens horizontal à comparer (face, dos). */
export const FACING_MIN_SIN = 0.05;
export interface FacingCheck { readonly id: string; readonly layer: 'geometry' | 'anatomy' | 'style'; readonly ok: boolean; readonly detail: string }
/** Direction de l'avant dans l'image (x image, + = droite) : [corps, tête]. */
export function frontImageX(bodyYawDeg: number, headYawDeg: number): readonly [number, number] {
  const cam = { yaw: bodyYawDeg, pitch: 0, pivot: { x: 0, y: 0, z: 0 } }, o = toView(p3(0, 0, 0), cam), f = toView(p3(0, 0, 1), cam);
  return [f.x - o.x, toCam(v3(0, 0, 1), { yaw: headYawDeg, pitch: 0 }).x] as const;
}
export function verifyFacing(bodyYawDeg: number, headYawDeg: number): FacingCheck {
  const [b, h] = frontImageX(bodyYawDeg, headYawDeg), flat = Math.abs(b) < FACING_MIN_SIN && Math.abs(h) < FACING_MIN_SIN, ok = flat || (b * h > 0 && Math.abs(b - h) < 0.1);
  return { id: 'facing.geo.same-side', layer: 'geometry', ok, detail: `avant du corps x = ${b.toFixed(2)}, avant de la tête x = ${h.toFixed(2)} à lacet corps ${bodyYawDeg}° / tête ${headYawDeg}° (même côté et même obliquité)` };
}
