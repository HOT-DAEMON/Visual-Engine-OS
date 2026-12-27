import { compileMouthExpression } from '../../face/mouth/grammar/compose';
import { getPath, neutral, PATH_RANGES, setPath } from '../../face/mouth/grammar/paths';
import { ExpressionLayerSpec, type ExpressionLayerInput } from '../../schema/face-mouth-grammar';
import { clamp } from '../math';
import { Mouth3D, type Mouth3DInput } from '../schema';
import { blend, poseAt, toMouth } from '../speech';

/**
 * GRAMMAIRE EXPRESSIVE 2D (12 familles, 55 variantes) → bouche volumétrique. Les familles restent la SOURCE UNIQUE : on compile leurs pulsions, puis chaque
 * chemin 2D est traduit en action anatomique. La famille `speech` passe par les visèmes 3D (`speech.ts`), jamais recopiés.
 */
type Pull = readonly [target: string, gain: number, sign?: '+' | '-'];
export const GRAMMAR_MAP: Readonly<Record<string, readonly Pull[]>> = {
  'mouth.open': [['jaw.open', 0.85], ['muscles.part', 0.35, '+']],
  'mouth.curve': [['muscles.smile', 0.7, '+'], ['muscles.frown', 0.8, '-']],
  'deform.expression.smile': [['muscles.smile', 0.55, '+'], ['muscles.frown', 0.5, '-']],
  'mouth.cornerAsym': [['muscles.smileR', 0.6, '+'], ['muscles.frownL', 0.15, '+'], ['muscles.smileL', 0.6, '-'], ['muscles.frownR', 0.15, '-']],
  'mouth.teeth.upper': [['muscles.upperRaise', 0.3], ['muscles.part', 0.45]],
  'mouth.teeth.lower': [['muscles.lowerDepress', 0.45], ['muscles.part', 0.2]],
  'mouth.gums': [['muscles.upperRaise', 0.6], ['lips.upperFollow', 0.5]],
  'mouth.tongue': [['tongue.lift', 0.25], ['tongue.dorsum', 0.3]],
  'mouth.aperture.span': [['muscles.pucker', 0.55, '-']],
  'mouth.aperture.shape': [['muscles.stretch', 0.45, '+'], ['muscles.pucker', 0.35, '-']],
  'mouth.commissure.depth': [['lips.cornerDepth', 0.5]],
  'mouth.commissure.pinch': [['muscles.stretch', 0.35, '+'], ['muscles.press', 0.4, '-']],
  'mouth.commissure.dimple': [['cheeks.dimple', 1]],
  'mouth.commissure.crease': [['cheeks.nasolabial', 0.6]],
  'mouth.cornerFolds': [['cheeks.nasolabial', 0.3]],
  'mouth.lips.tension': [['muscles.press', 0.55, '+']],
  'mouth.lips.roll': [['lips.eversion', -0.8]],
  'mouth.lips.sag': [['lips.sag', 1]],
  'mouth.lips.projection': [['lips.projection', 1]],
  'mouth.lips.vermilion.height': [['lips.vermilion.height', 1]],
  'mouth.lips.lower.center': [['lips.lower', 3]],
  'mouth.lips.sublabial.sulcus': [['cheeks.mentolabial', 0.5]],
  'mouth.lips.sublabial.center': [['muscles.mentalis', 0.5]],
  'mouth.lips.sublabial.bumpLeft': [['muscles.mentalis', 0.35]],
  'mouth.lips.sublabial.bumpRight': [['muscles.mentalis', 0.35]],
  'mouth.lips.furrows.depth': [['lips.furrows', 0.6]],
  'mouth.lips.furrows.density': [['lips.furrows', 0.4]],
  'mouth.lips.furrows.irregularity': [['lips.furrows', 0.2]],
  'mouth.shape.pucker': [['muscles.pucker', 1]],
  'mouth.oral.tongue.out': [['tongue.out', 1]],
  'mouth.dentition.tuck': [['muscles.lowerTuck', 1]],
  'deform.expression.ooh': [['muscles.pucker', 0.6]],
  'deform.expression.grimace': [['muscles.stretch', 0.6], ['muscles.lowerDepress', 0.35], ['muscles.upperRaise', 0.2]],
  'deform.expression.anger': [['muscles.sneerL', 0.35], ['muscles.sneerR', 0.35], ['muscles.frown', 0.15]],
  'deform.expression.surprise': [['jaw.open', 0.15], ['muscles.pucker', 0.12]],
  'deform.expression.disgust': [['muscles.sneerL', 0.7], ['muscles.sneerR', 0.45], ['muscles.upperRaise', 0.2]],
  'deform.expression.disdain': [['muscles.frown', 0.3], ['muscles.mentalis', 0.35]],
  'deform.expression.caricature': [['jaw.open', 0.1]],
  'deform.articulation.clench': [['jaw.clench', 1]],
  'deform.articulation.jawShift': [['jaw.lateral', 1]],
  'deform.articulation.protrusion': [['jaw.protrude', 1]],
  /* Traités à part : l'ouverture LOCALE (position + quantité) devient un élévateur unilatéral. */
  'mouth.aperture.local.at': [], 'mouth.aperture.local.amount': [],
};
/** Chemins de PEINTURE 2D sans équivalent anatomique ; le tremblement se rejoue dans le temps avec `tremor()` (motion.ts). */
export const GRAMMAR_IGNORED: Readonly<Record<string, string>> = {
  'mouth.cavity': 'profondeur peinte : la cavité est creusée', 'mouth.lineWave': 'ondulation du trait : voir tremor()', 'mouth.aperture.irregularity': 'idem',
  'mouth.aperture.centerBias': 'forme dessinée de la fente', 'mouth.aperture.edge': 'idem', 'mouth.aperture.lineWeight': 'épaisseur du trait 2D',
};
/** Variante de parole 2D → phonème 3D. */
const VISEME: Readonly<Record<string, string>> = { rest: 'sil', MBP: 'm', AH: 'a', EE: 'i', OO: 'ou', OH: 'o', FV: 'f', TH: 'th', L: 'l', SH: 'ch', SZ: 's' };
const SIGNED = new Set(['jaw.lateral', 'lips.eversion', 'lips.projection', 'tongue.tip']);
const RANGE: Readonly<Record<string, readonly [number, number]>> = { 'lips.lower': [4, 16], 'lips.upperFollow': [0, 1.5], 'jaw.protrude': [-0.3, 1] };

let defaults: Mouth3D | undefined;
export function applyGrammar(base: Mouth3DInput, layers: readonly ExpressionLayerInput[]): Mouth3DInput {
  defaults ??= Mouth3D.parse({});
  let out = structuredClone(base) as Record<string, unknown>;
  const speech = layers.filter((l) => l.family === 'speech'), rest = layers.filter((l) => l.family !== 'speech');
  for (const l of speech) {
    const L = ExpressionLayerSpec.parse(l), p = VISEME[L.variant ?? 'AH']!;
    out = blend(out, toMouth(out as Mouth3DInput, poseAt([{ p, start: 0, dur: 0.2 }], 0.1)) as Record<string, unknown>, L.intensity);
  }
  if (!rest.length) return out as Mouth3DInput;
  const patch = compileMouthExpression(rest);
  const delta = (path: string): number => { const x = getPath(patch, path); return typeof x === 'number' ? x - neutral(path) : 0; };
  const push = (target: string, d: number): void => {
    if (Math.abs(d) < 1e-6) return;
    const old = (getPath(out, target) ?? getPath(defaults, target) ?? 0) as number, [lo, hi] = RANGE[target] ?? (SIGNED.has(target) ? [-1, 1] : [0, 1]);
    setPath(out, target, clamp(old + d, lo, hi));
  };
  for (const [path, pulls] of Object.entries(GRAMMAR_MAP)) for (const [target, gain, sign] of pulls) {
    const d = delta(path);
    push(target, (sign === '+' ? Math.max(0, d) : sign === '-' ? Math.max(0, -d) : d) * gain);
  }
  const local = delta('mouth.aperture.local.amount');
  if (local > 0) push(`muscles.upperRaise${delta('mouth.aperture.local.at') < 0 ? 'L' : 'R'}`, 0.4 * local);
  const where = getPath(patch, 'mouth.oral.tongue.position'), family = getPath(patch, 'mouth.dentition.family');
  if (where === 'teeth') push('tongue.advance', 0.6);
  if (where === 'palate') { push('tongue.tip', 1); push('tongue.lift', 0.55); }
  if (typeof family === 'string') setPath(out, 'teeth.family', family);
  return out as Mouth3DInput;
}
/** Chemins de la grammaire qui ne sont ni traduits ni écartés explicitement (doit rester vide : contrôlé par les tests). */
export const unmappedPaths = (): string[] => Object.keys(PATH_RANGES).filter((p) => !(p in GRAMMAR_MAP) && !(p in GRAMMAR_IGNORED));
