import { FaceParams, type FaceParamsInput } from '../../../schema';

/** Plage [min, max] de chaque chemin que la grammaire peut piloter. Un test vérifie que chaque borne est ACCEPTÉE par `FaceParams` (la table ne peut pas dériver du schéma). */
export const PATH_RANGES: Readonly<Record<string, readonly [number, number]>> = {
  'mouth.open': [0, 1], 'mouth.curve': [-1, 1], 'mouth.cornerAsym': [-1, 1], 'mouth.lineWave': [0, 1], 'mouth.cornerFolds': [0, 1],
  'mouth.teeth.upper': [0, 1], 'mouth.teeth.lower': [0, 1], 'mouth.gums': [0, 1], 'mouth.tongue': [0, 1], 'mouth.cavity': [0, 1],
  'mouth.aperture.span': [0, 1], 'mouth.aperture.shape': [-1, 1], 'mouth.aperture.centerBias': [0, 1], 'mouth.aperture.edge': [0, 1],
  'mouth.aperture.irregularity': [0, 1], 'mouth.aperture.lineWeight': [0, 1], 'mouth.aperture.local.at': [-1, 1], 'mouth.aperture.local.amount': [-1, 1],
  'mouth.commissure.depth': [0, 1], 'mouth.commissure.pinch': [-1, 1], 'mouth.commissure.dimple': [0, 1], 'mouth.commissure.crease': [0, 1],
  'mouth.lips.tension': [-1, 1], 'mouth.lips.roll': [-1, 1], 'mouth.lips.sag': [0, 1], 'mouth.lips.projection': [-1, 1],
  'mouth.lips.vermilion.height': [0, 1], 'mouth.lips.lower.center': [0, 1],
  'mouth.lips.sublabial.sulcus': [0, 1], 'mouth.lips.sublabial.center': [0, 1], 'mouth.lips.sublabial.bumpLeft': [0, 1], 'mouth.lips.sublabial.bumpRight': [0, 1],
  'mouth.lips.furrows.depth': [0, 1], 'mouth.lips.furrows.density': [0, 1], 'mouth.lips.furrows.irregularity': [0, 1],
  'mouth.shape.pucker': [0, 1], 'mouth.oral.tongue.out': [0, 1], 'mouth.dentition.tuck': [0, 1],
  'deform.expression.smile': [-1, 1], 'deform.expression.grimace': [0, 1], 'deform.expression.anger': [0, 1], 'deform.expression.surprise': [0, 1],
  'deform.expression.disgust': [0, 1], 'deform.expression.disdain': [0, 1], 'deform.expression.ooh': [0, 1], 'deform.expression.caricature': [0, 1],
  'deform.articulation.clench': [0, 1], 'deform.articulation.jawShift': [-1, 1], 'deform.articulation.protrusion': [-1, 1],
};

/** Modes à activer pour que les chemins étendus soient réellement LUS par le rendu (sinon ils sont ignorés : `legacy`). */
export const EXTENDED_MODES: Readonly<Record<string, string>> = {
  'mouth.lips.mode': 'detailed', 'mouth.dentition.mode': 'individual', 'mouth.oral.mode': 'anatomical', 'mouth.cavityLight.mode': 'on',
};
/** Chemins lus par le rendu historique (`engine: 'legacy'` ne pilote que ceux-là). */
export const LEGACY_PATHS = (p: string): boolean => /^(mouth\.(open|curve|cornerAsym|lineWave|cornerFolds|teeth|gums|tongue|cavity)|deform\.)/.test(p) && !p.startsWith('mouth.tongue.');

export function getPath(obj: unknown, path: string): unknown {
  let cur = obj;
  for (const k of path.split('.')) { if (cur === null || typeof cur !== 'object') return undefined; cur = (cur as Record<string, unknown>)[k]; }
  return cur;
}
export function setPath(obj: Record<string, unknown>, path: string, value: unknown): void {
  const ks = path.split('.');
  let cur = obj;
  for (let i = 0; i < ks.length - 1; i++) {
    const k = ks[i] as string;
    const next = cur[k];
    cur[k] = next && typeof next === 'object' ? { ...(next as object) } : {};
    cur = cur[k] as Record<string, unknown>;
  }
  cur[ks[ks.length - 1] as string] = value;
}

let defaults: unknown;
/** Valeur par défaut (neutre) d'un chemin, lue UNE fois dans le schéma. */
export function neutral(path: string): number {
  defaults ??= FaceParams.parse({});
  const v = getPath(defaults, path);
  return typeof v === 'number' ? v : 0;
}
/** Valeur de la morphologie `base` (patch partiel de `FaceParams`) pour un chemin, sinon le défaut du schéma. */
export function baseValue(base: FaceParamsInput | undefined, path: string): number {
  const v = getPath(base, path);
  return typeof v === 'number' ? v : neutral(path);
}
