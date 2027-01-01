import type { V3 } from '../sweep/turn/space';
import { HEAD_METERS } from './spaces';

/**
 * TRAÎNÉE D'UNE MÈCHE. Le vent ne pousse pas un cheveu « à sa vitesse » : il l'accélère selon la vitesse RELATIVE air − cheveu, au carré, et surtout EN TRAVERS du fil (le long du fil l'air glisse).
 * a = c⊥·|r⊥|·r⊥ + c∥·|r∥|·r∥  (r en m/s, c en 1/m, a en m/s²). Un cheveu emporté à la vitesse de l'air ne subit plus rien.
 */
export const DRAG_ACROSS = 0.12;
export const DRAG_ALONG = 0.02;

function split(r: V3, tangent: V3): { across: V3; along: V3 } {
  const d = r[0] * tangent[0] + r[1] * tangent[1] + r[2] * tangent[2];
  const along: V3 = [tangent[0] * d, tangent[1] * d, tangent[2] * d];
  return { along, across: [r[0] - along[0], r[1] - along[1], r[2] - along[2]] };
}
/**
 * L'air CONTOURNE la tête : écoulement potentiel autour d'une sphère (`r` = du centre de la tête au point, en rayons de tête). Point d'arrêt face au vent, accélération sur les côtés : c'est ce détour qui écarte
 * les mèches sous un courant vertical, qui glisserait sinon le long des fils sans les soulever. Pas de sillage modélisé.
 */
export function aroundHead(air: V3, r: V3): V3 {
  const d = Math.hypot(...r); if (d < 1e-6) return air;
  const n: V3 = [r[0] / d, r[1] / d, r[2] / d]; const k = 0.5 / Math.max(1, d) ** 3; const along = air[0] * n[0] + air[1] * n[1] + air[2] * n[2];
  return [air[0] + k * (air[0] - 3 * along * n[0]), air[1] + k * (air[1] - 3 * along * n[1]), air[2] + k * (air[2] - 3 * along * n[2])];
}

/** Accélération (H/s²) due à l'air `air` (m/s) sur un point de mèche de vitesse `hair` (H/s) et de direction unitaire `tangent`. */
export function dragAcceleration(air: V3, hair: V3, tangent: V3): V3 {
  const r: V3 = [air[0] - hair[0] * HEAD_METERS, air[1] - hair[1] * HEAD_METERS, air[2] - hair[2] * HEAD_METERS];
  const { across, along } = split(r, tangent); const a = Math.hypot(...across) * DRAG_ACROSS, b = Math.hypot(...along) * DRAG_ALONG;
  return [(a * across[0] + b * along[0]) / HEAD_METERS, (a * across[1] + b * along[1]) / HEAD_METERS, (a * across[2] + b * along[2]) / HEAD_METERS];
}
/** Variation de vitesse (H/s) pendant `dt`, intégrée en IMPLICITE : jamais de dépassement de la vitesse de l'air, quel que soit le vent. */
export function dragImpulse(air: V3, hair: V3, tangent: V3, dt: number): V3 {
  const r: V3 = [air[0] - hair[0] * HEAD_METERS, air[1] - hair[1] * HEAD_METERS, air[2] - hair[2] * HEAD_METERS];
  const { across, along } = split(r, tangent); const a = Math.hypot(...across) * DRAG_ACROSS * dt, b = Math.hypot(...along) * DRAG_ALONG * dt;
  const ka = a / (1 + a) / HEAD_METERS, kb = b / (1 + b) / HEAD_METERS;
  return [ka * across[0] + kb * along[0], ka * across[1] + kb * along[1], ka * across[2] + kb * along[2]];
}
