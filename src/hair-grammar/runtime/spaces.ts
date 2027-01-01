import { poseOf, qConj, qRotate, type Quat } from '../structure/quat';
import { cameraMatrix, HEAD_CENTRE, apply, type HeadPose, type V3 } from '../sweep/turn/space';

/**
 * LES QUATRE REPÈRES (passe 54). Même orientation partout (x à droite, y vers le BAS, z vers le lecteur), unité H = hauteur de tête.
 *  - `hair_local` : le repère du dessin (s, t, profondeur) ; sommet du crâne t = 0, menton t = 1.
 *  - `head`       : origine au pivot de rotation de la tête.
 *  - `world`      : tête tournée (quaternion) et déplacée. La GRAVITÉ et le VENT n'existent que dans ce repère.
 *  - `camera`     : vue de la caméra. Ni la gravité, ni le vent, ni la simulation n'en dépendent.
 * Les types portent le repère : mélanger deux repères est une erreur de compilation.
 */
declare const SPACE: unique symbol;
export type In<S extends string> = V3 & { readonly [SPACE]?: S };
export type Local = In<'hair_local'>;
export type HeadV = In<'head'>;
export type World = In<'world'>;
export type CameraV = In<'camera'>;

export const HEAD_METERS = 0.23;                       // hauteur de tête réelle : convertit les m et m/s en H
export const GRAVITY_MS2 = 9.81;
/** Gravité du monde, en H/s², vers le bas (y). */
export const GRAVITY: World = [0, GRAVITY_MS2 / HEAD_METERS, 0];

export interface HeadState { readonly q: Quat; readonly position: World; readonly pivot: Local }

const vec = (v: { x: number; y: number; z: number }): V3 => [v.x, v.y, v.z];
const obj = (v: V3): { x: number; y: number; z: number } => ({ x: v[0], y: v[1], z: v[2] });

/** Pose (angles non repliés) + position du monde → état de la tête ; la rotation est le quaternion de `structure/quat.ts` (même ordre que le dessin tourné : lacet, tangage, roulis). */
export function headState(pose: HeadPose, position: V3 = [0, 0, 0]): HeadState {
  return { q: poseOf(pose.yaw ?? 0, pose.pitch ?? 0, pose.roll ?? 0).q, position, pivot: pose.pivot ?? HEAD_CENTRE };
}
export const localToHead = (h: HeadState, p: Local): HeadV => [p[0] - h.pivot[0], p[1] - h.pivot[1], p[2] - h.pivot[2]];
export const headToLocal = (h: HeadState, p: HeadV): Local => [p[0] + h.pivot[0], p[1] + h.pivot[1], p[2] + h.pivot[2]];
export function headToWorld(h: HeadState, p: HeadV): World { const r = vec(qRotate(h.q, obj(p))); return [r[0] + h.pivot[0] + h.position[0], r[1] + h.pivot[1] + h.position[1], r[2] + h.pivot[2] + h.position[2]]; }
export function worldToHead(h: HeadState, p: World): HeadV { return vec(qRotate(qConj(h.q), obj([p[0] - h.pivot[0] - h.position[0], p[1] - h.pivot[1] - h.position[1], p[2] - h.pivot[2] - h.position[2]]))) as HeadV; }
export const localToWorld = (h: HeadState, p: Local): World => headToWorld(h, localToHead(h, p));
export const worldToLocal = (h: HeadState, p: World): Local => headToLocal(h, worldToHead(h, p));
export const rotateToWorld = (h: HeadState, v: V3): World => vec(qRotate(h.q, obj(v)));
/** Monde → caméra (centrée sur le pivot) : la projection `screenOf` du dessin tourné fait la même chose. */
export const worldToCamera = (pose: HeadPose, p: World): CameraV => apply(cameraMatrix(pose), [p[0] - (pose.pivot ?? HEAD_CENTRE)[0], p[1] - (pose.pivot ?? HEAD_CENTRE)[1], p[2] - (pose.pivot ?? HEAD_CENTRE)[2]]);
