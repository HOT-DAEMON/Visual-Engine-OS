import { resolveAppearance } from '../src/appearance';
import { mouthExt } from '../src/face/mouth/ext';
import { renderStructure } from '../src/render/face/structure';
import { lightVector } from '../src/lighting/light';
import { Appearance, type FaceParamsInput } from '../src/schema';
import { bundle } from './helpers-structure';

export const SKIN = '#c68f6a';
const L = lightVector({ azimuthDeg: 330, elevationDeg: 55, color: '#ffffff', intensity: 1 });
const RA = resolveAppearance(SKIN, Appearance.parse({}));

/** Bouche complète d'un visage : géométrie historique, extension, calques rendus (markup). `open` : bouche ouverte + sourire (dents et langue visibles). */
export function mx(patch: FaceParamsInput = {}) {
  const b = bundle(patch);
  const ext = mouthExt(b.p, b.lm, b.mouth, b.nose);
  const layers = renderStructure('t', b.p, b.lm, b.nose, SKIN, RA, L);
  return { ...b, base: b.mouth, ext, layers, markup: layers.mouth.join(''), defs: layers.defs.join('') };
}
export const OPEN = { mouth: { open: 0.75, gums: 0.8, tongue: 0.7 }, deform: { expression: { smile: 0.8 } } } as const;
/** Fusion profonde de morceaux de `mouth` (les tests combinent ouverture + extension). */
export const withMouth = (m: Record<string, unknown>, rest: Record<string, unknown> = {}): FaceParamsInput => ({ ...OPEN, ...rest, mouth: { ...OPEN.mouth, ...m } }) as FaceParamsInput;
export const digest = (patch: FaceParamsInput): string => JSON.stringify(bundle(patch).mouth);
