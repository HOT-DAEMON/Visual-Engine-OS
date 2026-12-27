import { renderHeadWithMouth, type HeadOptions, type HeadRender } from '../host/turntable';
import type { HeadTurnSpec, View } from '../../head-turntable/types';
import type { Mouth3DInput } from '../schema';
import { check, type Check } from './geometry';

/**
 * TÊTE ENTIÈRE : à l'ouverture, la mâchoire reste d'un seul tenant (un menton qui descend sans son dessous pend et ouvre une encoche sous la
 * mandibule — défaut réellement observé) et les lèvres restent visibles de face comme de profil.
 */
export function checkHead(spec: HeadTurnSpec, input: Mouth3DInput, view: View, o: HeadOptions = {}): { checks: Check[]; render: HeadRender } {
  const render = renderHeadWithMouth(spec, input, view, o), facing = Math.abs(view.yaw) <= 90 && Math.abs(view.pitch) <= 30;
  return { render, checks: [
    ...(render.jawFollow === null ? [] : [check('anatomy', 'tete-sous-menton-suit-le-menton', render.jawFollow, 0.8, 1.2)]),
    ...(facing ? [check('style', 'tete-levres-visibles-px', render.visible[2] ?? 0, 20, render.width * render.height * (o.ss ?? 2) ** 2)] : []),
  ] };
}
