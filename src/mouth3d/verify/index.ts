import { renderMouth, type Rendered, type ViewOptions } from '../render/image';
import type { Mouth3DInput } from '../schema';
import { checkAnatomy } from './anatomy';
import { checkGeometry, type Check } from './geometry';
import { checkStyle } from './style';

export type { Check } from './geometry';
export { rotationMatrix } from './matrix';
export interface Verdict { readonly ok: boolean; readonly checks: Check[]; readonly render: Rendered }

/** COUCHE DE VÉRIFICATION d'un rendu : géométrie, anatomie, style. À appeler après tout rendu dont la qualité doit être garantie. */
export function verifyMouth(input: Mouth3DInput, view: ViewOptions = {}): Verdict {
  const render = renderMouth(input, view), checks = [...checkGeometry(render.assembly), ...checkAnatomy(render.assembly), ...checkStyle(render)];
  return { ok: checks.every((c) => c.ok), checks, render };
}
