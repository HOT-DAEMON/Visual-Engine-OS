import { PHOTO_IRIS_FAMILIES, PHOTO_IRIS_MEASURES, photoIrisFamily, type PhotoIris } from './eye-iris-families-photo';
import { PHOTO2_IRIS_FAMILIES, PHOTO2_IRIS_MEASURES, photoIrisFamily2 } from './eye-iris-families-photo2';
import { PHOTO3_IRIS_FAMILIES, PHOTO3_IRIS_MEASURES, photoIrisFamily3 } from './eye-iris-families-photo3';
import { PHOTO4_IRIS_FAMILIES, PHOTO4_IRIS_MEASURES, photoIrisFamily4 } from './eye-iris-families-photo4';
import { PHOTO5_IRIS_FAMILIES, PHOTO5_IRIS_MEASURES, photoIrisFamily5 } from './eye-iris-families-photo5';

/**
 * REGISTRE UNIQUE des familles d'iris tirées d'une référence (passes 9, 10, 49, 50, 54) : identifiant → référence mesurée → constructeur.
 * SOURCE UNIQUE du pipeline de visage (`eyeIris`), de la mesure de fidélité (`scripts/eye-iris-fidelity.ts`) et de la vérification.
 * Les listes d'origine restent la vérité de chaque passe : ce module ne fait que les réunir (aucune donnée recopiée).
 */
export interface IrisFamilyEntry {
  readonly id: string;
  /** Numéro de la référence (`references/eyes`), ex. '36b' : clé des mesures polaires. */
  readonly ref: string;
  readonly build: (rnd: () => number) => PhotoIris;
}

const entries = <F extends string>(ids: readonly F[], measures: Record<F, { readonly ref: string }>, build: (f: F, rnd: () => number) => PhotoIris): IrisFamilyEntry[] =>
  ids.map((id) => ({ id, ref: measures[id].ref, build: (rnd) => build(id, rnd) }));

export const IRIS_REGISTRY: readonly IrisFamilyEntry[] = [
  ...entries(PHOTO_IRIS_FAMILIES, PHOTO_IRIS_MEASURES, photoIrisFamily),
  ...entries(PHOTO2_IRIS_FAMILIES, PHOTO2_IRIS_MEASURES, photoIrisFamily2),
  ...entries(PHOTO3_IRIS_FAMILIES, PHOTO3_IRIS_MEASURES, photoIrisFamily3),
  ...entries(PHOTO4_IRIS_FAMILIES, PHOTO4_IRIS_MEASURES, photoIrisFamily4),
  ...entries(PHOTO5_IRIS_FAMILIES, PHOTO5_IRIS_MEASURES, photoIrisFamily5),
];

export const IRIS_FAMILY_IDS: readonly string[] = IRIS_REGISTRY.map((e) => e.id);

export function irisEntry(id: string): IrisFamilyEntry {
  const e = IRIS_REGISTRY.find((x) => x.id === id);
  if (!e) throw new Error(`Famille d'iris inconnue : ${id} (connues : ${IRIS_FAMILY_IDS.join(', ')})`);
  return e;
}
