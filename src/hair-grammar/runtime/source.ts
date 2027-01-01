import type { V3, HeadPose } from '../sweep/turn/space';
import { GRAVITY, localToWorld, rotateToWorld, headState, type Local, type World } from './spaces';

/**
 * LE CONTRAT COMMUN : toute chevelure, quelle que soit son origine (dessin 2D, chaînes Verlet 3D, reconstruction de volume), se présente comme des FILS GUIDES en `hair_local`, plus une CIBLE pour chaque pose de tête :
 *  - où chaque point des fils devrait être au repos dans cette pose (repère monde, sans le déplacement de la tête) ;
 *  - la gravité déjà « contenue » dans cette forme (`carried`). Le solveur applique la gravité du monde MOINS celle-ci : au repos rien ne bouge (initialisation sans affaissement), tête tournée la différence tire vers le bas du monde.
 */
export interface Chain {
  readonly id: string;
  /** Points en `hair_local`, racine en premier. */
  readonly rest: readonly Local[];
  /** Raideur de rappel vers la cible, en Hz, par point. */
  readonly hz: readonly number[];
}
export interface Target { readonly chains: readonly (readonly World[])[]; readonly carried: World }
export interface HairSource {
  readonly kind: 'dessin-2d' | 'verlet-3d' | 'volume-3d';
  readonly chains: readonly Chain[];
  /** Liens souples entre fils voisins [fil a, point a, fil b, point b] : la nappe reste une nappe. */
  readonly links: readonly (readonly [number, number, number, number])[];
  readonly target: (pose: HeadPose) => Target;
}

export const HZ_ROOT = 9;
export const HZ_TIP = 1.3;
const smooth = (x: number): number => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };
/** Raideur le long d'un fil : ferme à la racine, souple aux pointes (selon la distance parcourue, en H). */
export function stiffnessAlong(rest: readonly V3[]): number[] {
  let d = 0;
  return rest.map((p, i) => { if (i) d += Math.hypot(p[0] - rest[i - 1]![0], p[1] - rest[i - 1]![1], p[2] - rest[i - 1]![2]); return HZ_ROOT + (HZ_TIP - HZ_ROOT) * smooth(d / 0.9); });
}

/** Source RIGIDEMENT attachée à la tête (chaînes Verlet, volume reconstruit) : la cible est la forme au repos tournée avec la tête, qui contient la gravité de la tête droite, tournée avec elle. */
export function rigidSource(kind: HairSource['kind'], chains: readonly { readonly id: string; readonly rest: readonly V3[] }[], links: HairSource['links'] = []): HairSource {
  const list: Chain[] = chains.filter((c) => c.rest.length > 1).map((c) => ({ id: c.id, rest: c.rest, hz: stiffnessAlong(c.rest) }));
  return { kind, chains: list, links, target: (pose) => { const h = headState(pose); return { chains: list.map((c) => c.rest.map((p) => localToWorld(h, p))), carried: rotateToWorld(h, GRAVITY) }; } };
}
