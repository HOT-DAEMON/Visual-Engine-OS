import { turnSvg, type TurnOpts } from '../sweep/turn/scene';
import { cameraMatrix, apply, screenOf, type V3, type HeadPose } from '../sweep/turn/space';
import type { HairSource } from './source';
import type { SimState } from './solver';
import { chainsOf } from './solver';
import type { SweepSource } from './sweep-source';
import { HEAD_CENTRE } from '../sweep/turn/space';

/** PROJECTION puis RENDU d'un état. La caméra n'entre qu'ici. */
export type Camera = Pick<HeadPose, 'azimuth' | 'elevation' | 'persp'>;

/** La chevelure dessinée : le dessin 2D tourné (`turnSvg`), déformé par l'écart simulé ; la tête déplacée déplace l'image entière. */
export function renderSweep(src: SweepSource, state: SimState, o: TurnOpts & { readonly camera?: Camera } = {}): string {
  const pose: HeadPose = { ...state.input.pose, ...o.camera };
  const p = state.input.position ?? [0, 0, 0];
  const s = apply(cameraMatrix(pose), p);
  const disp = src.displacement(state);
  return turnSvg(src.seed, pose, { ...o, ...(disp ? { disp } : {}), shift: [s[0], s[1]] });
}

/** Toute source : les fils projetés par la même caméra (vue de contrôle, pas un rendu artistique). */
export function projectChains(src: HairSource, state: SimState, camera: Camera = {}): { readonly x: number; readonly y: number; readonly z: number }[][] {
  const pose: HeadPose = { ...camera, pivot: (state.input.pose.pivot ?? HEAD_CENTRE) as V3 };
  return chainsOf(src, state).points.map((c) => c.map((q) => screenOf(pose, q)));
}
