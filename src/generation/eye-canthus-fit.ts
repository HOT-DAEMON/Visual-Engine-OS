import { caruncleSizeForRx, canthusAngleRange, roundnessForCanthusAngle } from '../geometry/eye';
import { EyeSpec } from '../schema';
import type { CanthusMeasure } from './eye-iris-families-photo';
import type { EyeInput } from './random-eye-helpers';

/** Plage minimale d'angle sur laquelle `canthi.inner.roundness` agit (degrés) : en dessous (styles `chibi`, `angular`… dont le coin interne est fixé par la silhouette), poser la valeur serait un paramètre orphelin. */
export const CANTHUS_MIN_RANGE_DEG = 2;

/**
 * Pose sur un œil les canthi MESURÉS sur la référence de sa famille d'iris (passe 32), calculés sur la FORME RÉELLE de cet œil (pas de table par style) :
 *  - angle interne / externe -> `canthi.inner.roundness` / `canthi.outer.roundness` par inversion de la géométrie (`roundnessForCanthusAngle`, passe 34 : côté externe ajouté) — seulement si la silhouette laisse `roundness` agir ;
 *  - caroncule -> `canthi.inner.color` (teinte médiane mesurée) et `canthi.inner.caruncle` (largeur mesurée en rayons d'iris, convertie par `caruncleSizeForRx`, bornée à `CARUNCLE_MAX` = 1,5 depuis la passe 33 : la caroncule de 10b demande 1,40, le plafond de 1 la tronquait à 0,08 w ; l'ancienne plage 0–1 est inchangée).
 * Sans mesure : l'œil est rendu inchangé (même objet).
 */
export function applyCanthusMeasure(e: EyeInput, m: CanthusMeasure | undefined): EyeInput {
  if (!m) return e;
  const spec = EyeSpec.parse({ kind: 'eye', id: 'canthus-fit', shape: e.shape ?? {}, canthi: e.canthi ?? {}, iris: { radius: (e.iris as { radius?: number } | undefined)?.radius ?? undefined } });
  const inner: Record<string, unknown> = {}; const outer: Record<string, unknown> = {};
  // Un angle n'est posé que si `roundness` agit réellement sur la silhouette (plage ≥ CANTHUS_MIN_RANGE_DEG) ; hors de la plage atteignable, `roundnessForCanthusAngle` borne à 0 ou 1 (angle le plus proche ATTEIGNABLE).
  const pose = (side: 'inner' | 'outer', deg: number | undefined, into: Record<string, unknown>): void => {
    if (deg === undefined) return;
    const [a0, a1] = canthusAngleRange(spec.shape, spec.canthi, side);
    if (a1 - a0 >= CANTHUS_MIN_RANGE_DEG) into.roundness = roundnessForCanthusAngle(spec.shape, spec.canthi, side, deg);
  };
  pose('inner', m.innerAngleDeg, inner); pose('outer', m.outerAngleDeg, outer);
  if (m.caruncle) {
    const R = spec.iris.radius * spec.shape.height;   // rayon d'iris du moteur (px de la forme)
    inner.color = m.caruncle.color; inner.caruncle = +caruncleSizeForRx(spec.shape.width, (m.caruncle.widthR * R) / 2).toFixed(3);
  }
  if (Object.keys(inner).length === 0 && Object.keys(outer).length === 0) return e;
  const c = (e.canthi ?? {}) as { inner?: object; outer?: object };
  return { ...e, canthi: { ...c, ...(Object.keys(inner).length ? { inner: { ...(c.inner ?? {}), ...inner } } : {}), ...(Object.keys(outer).length ? { outer: { ...(c.outer ?? {}), ...outer } } : {}) } } as EyeInput;
}
