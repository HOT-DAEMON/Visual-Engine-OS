import { mulberry32 } from '../../src/core/prng';
import { applyIrisPreset } from '../../src/generation/eye-gallery-ext2';
import { irisEntry } from '../../src/generation/eye-iris-registry';

/** Cas adverses du § 11 de EYES-UNIVERSAL-COVERAGE-SPEC, partagés par le test et la planche. Chaque cas est un œil isolé (ou une paire) poussé à ses bornes. */
type Obj = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const eye = (o: Obj = {}): Obj => ({ kind: 'eye', id: 'e', seed: 7, transform: { x: 200, y: 200 }, ...o });
const iris = (family: string, o: Obj): Obj => applyIrisPreset(o as never, irisEntry(family).build(mulberry32(7)), String(o.shape?.style ?? 'almond'), false) as Obj;
const shape = (o: Obj): Obj => ({ style: 'almond', width: 160, height: 80, ...o });

export const ADVERSARIAL: readonly (readonly [string, readonly Obj[]])[] = [
  ['aplati-iris-multiple-regard-haut', [eye({ shape: shape({ height: 30 }), pupil: { multiple: { count: 4, layout: 'ring' } }, gaze: { pitchDeg: 35 } })]],
  ['rond-paupiere-lourde-cils-longs', [eye({ shape: shape({ style: 'round', height: 150, openness: 0.35 }), lids: { thickness: 0.18 }, lashes: { upper: { count: 40, length: 0.6, thickness: 1.5 } } })]],
  ['paire-asymetrique', [eye({ id: 'a', transform: { x: 100, y: 200 }, shape: shape({ width: 120, openness: 1.2, tiltDeg: 25 }) }), eye({ id: 'b', transform: { x: 300, y: 200 }, shape: shape({ width: 110, openness: 0.4, tiltDeg: -20 }) })]],
  ['petit-microdetails-max', [eye({ shape: shape({ width: 18, height: 10 }), microdetail: { skinRelief: { pores: 1, lines: 1 }, vessels: { density: 1 }, imperfections: 8 } })]],
  ['expression-forte-vieillesse', [eye({ expression: { kind: 'angry', intensity: 1 }, microdetail: { skinRelief: { pores: 1, lines: 1 } }, lids: { crease: { height: 0.6, depth: 1 } } })]],
  ['cornee-presque-fermee', [eye({ shape: shape({ openness: 0.08 }), cornea: { curvature: 1.1, depth: 1.2, projection: 1 } })]],
  ['sourcil-bas-rides', [eye({ eyebrow: { gap: 0, thickness: 0.4, pinch: 1 }, expression: { kind: 'angry', intensity: 1 } })]],
  ['occlusion-totale-famille', [eye(iris('astrolabe-moon', eye({ shape: shape({ openness: 0.05 }) })))]],
  ['tourne-75', [eye({ headTurn: { yawDeg: 75, model: 'sphere' } })]],
  ['patte-d-oie-tempe-tournee', [eye({ headTurn: { yawDeg: 45, model: 'sphere' }, microdetail: { canthusLines: {}, skinRelief: { lines: 1 } }, periocular: { visibility: 1, volume: 0.8 } })]],
  ['pupille-geante-fente-regard-lateral', [eye({ pupil: { shape: 'slit_vertical', size: 0.7 }, gaze: { yawDeg: 45 } })]],
];
