import { createHash } from 'node:crypto';
import { generateRandomFace } from '../../src';
import { SceneSpec } from '../../src/schema/scene';
import { Head3dSpec } from '../../src/schema/head-3d';
import { head3dSubject } from '../../src/render/head-3d';
import { renderHead, defaultFrame } from '../../src/head-turntable';
import { buildParts } from '../../src/head-turntable/parts';
import { lightModelOfSpec, patternById } from '../../src/relief';
import { noseCrop } from '../diversity/nose-axes';

/**
 * SONDE DE CONSOMMATION : un paramètre passe de sa borne basse à sa borne haute sur la MÊME tête ; on compare, chemin par chemin,
 * ce qui sort réellement (pixels et géométrie). Un champ « lu par le code » mais sans écart de sortie est un orphelin.
 * Chemins : face 2D `veil`, face 2D `sculpted`, tête 3D par régions, tête 3D volumétrique.
 */
export const PATHS = ['veil', 'sculpted', 'regions3d', 'volume'] as const;
export type Path = (typeof PATHS)[number];
/** Écart de somme RGB au-delà duquel un pixel compte comme visiblement changé (même seuil que `scripts/diversity/nose-axes.ts`). */
export const VISIBLE_DELTA = 24;
export const FRAME3D = 600;
export const VIEWS3D: readonly (readonly [number, number])[] = [[0, 0], [35, 0], [20, -25]];

export interface Effect { readonly touched: number; readonly visible: number; readonly geometry: boolean }
export type Edit = Readonly<Record<string, unknown>>;

export function setAt(o: Record<string, any>, path: string, v: unknown): void {
  const keys = path.split('.');
  let c = o;
  for (const k of keys.slice(0, -1)) c = c[k] ??= {};
  c[keys[keys.length - 1]!] = v;
}

const q = patternById('three-quarter-right');
export const LIGHT = lightModelOfSpec({}, { style: q.style, shadowHue: q.shadowHue, bias: q.bias, light: { azimuthDeg: q.azimuthDeg, elevationDeg: q.elevationDeg, shadowHardness: q.hardness, sourceSize: q.sourceSize } } as never);

/** Tête 3D (crâne rasé) portant le nez édité. `volume` ajoute le nez volumétrique aux valeurs par défaut. */
export function headSpec(seed: number, volume: boolean, edit: Edit, style: Edit = {}): ReturnType<typeof head3dSubject>['spec'] {
  const F = generateRandomFace(seed, { id: 'f', hair: { style: 'bald' } as never, facialHair: { beard: 'none', mustache: 'none' } as never, anatomy: { nose: { finish: 'sculpted', ...(volume ? { volume: {} } : {}) } } as never, ...(style as object) });
  const host = SceneSpec.parse({ width: 100, height: 100, objects: F.objects } as never).objects.find((x: { id: string }) => x.id === 'f') as any;
  const nose = structuredClone(host.face.nose);
  for (const [p, v] of Object.entries(edit)) setAt(nose, p, v);
  return head3dSubject({ ...host, face: { ...host.face, nose } }, Head3dSpec.parse({ kind: 'head_3d', id: 'h', host: 'f' })).spec;
}

export function noseGeometryHash(spec: Parameters<typeof buildParts>[0]): string {
  const h = createHash('sha1');
  for (const m of buildParts(spec)) h.update(JSON.stringify([m.id, m.P, m.T]));
  return h.digest('hex');
}

function pixels3d(spec: Parameters<typeof buildParts>[0], view: readonly [number, number]): Uint8ClampedArray {
  return renderHead({ yaw: view[0], pitch: view[1] }, spec, { frame: defaultFrame(FRAME3D), ss: 1, background: '#ffffff', light: LIGHT }).rgba;
}

export function countDiff(a: ArrayLike<number>, b: ArrayLike<number>): { touched: number; visible: number } {
  let touched = 0, visible = 0;
  for (let i = 0; i < a.length; i += 4) {
    const d = Math.abs(a[i]! - b[i]!) + Math.abs(a[i + 1]! - b[i + 1]!) + Math.abs(a[i + 2]! - b[i + 2]!);
    if (d > 0) touched++;
    if (d > VISIBLE_DELTA) visible++;
  }
  return { touched, visible };
}

export function effect(path: Path, seed: number, lo: Edit, hi: Edit): Effect {
  if (path === 'veil' || path === 'sculpted') {
    const d = countDiff(noseCrop(seed, path, { ...lo }).pixels, noseCrop(seed, path, { ...hi }).pixels);
    return { ...d, geometry: false };
  }
  const a = headSpec(seed, path === 'volume', lo), b = headSpec(seed, path === 'volume', hi);
  const geometry = noseGeometryHash(a) !== noseGeometryHash(b);
  let touched = 0, visible = 0;
  for (const view of VIEWS3D) {
    const d = countDiff(pixels3d(a, view), pixels3d(b, view));
    touched = Math.max(touched, d.touched); visible = Math.max(visible, d.visible);
    // La vue suivante n'est calculée que si celle-ci ne montre rien de net.
    if (visible > 60) break;
  }
  return { touched, visible, geometry };
}
