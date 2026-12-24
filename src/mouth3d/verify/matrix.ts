import { assemble } from '../assemble';
import { isInternal } from '../anatomy/aperture';
import { rad } from '../math';
import { MAT } from '../mesh';
import { camera } from '../render/image';
import { rasterize } from '../render/raster';
import { crossings } from './coverage';
import type { Mouth3DInput } from '../schema';

export interface MatrixReport { poses: number; failures: string[]; minLipPixels: number; maxHoleRatio: number; maxRollDrift: number; maxMirrorDrift: number; maxStep: number }

/**
 * Matrice croisée des trois axes (−90° … 90°) sur la géométrie réelle, en basse définition. Invariants : lèvres visibles dès que la face regarde la caméra ;
 * aucun trou dans la fenêtre buccale ; aire stable sous roulis ; symétrie gauche / droite en lacet ; aucune discontinuité entre deux pas voisins.
 */
export function rotationMatrix(input: Mouth3DInput, step = 10, W = 88, H = 72): MatrixReport {
  const A = assemble({ ...input, saliva: { state: 'dry' } }), angles: number[] = [];
  for (let a = -90; a <= 90; a += step) angles.push(a);
  const k = W / 120, areas = new Map<string, number>(), out = A.q.tongue.out;
  const R: MatrixReport = { poses: 0, failures: [], minLipPixels: Infinity, maxHoleRatio: 0, maxRollDrift: 0, maxMirrorDrift: 0, maxStep: 0 };
  for (const yaw of angles) for (const pitch of angles) for (const roll of angles) {
    const cam = camera({ yaw, pitch, roll }, k, W / 2, H / 2, 6);
    const win = rasterize([A.aperture], cam, W, H), gb = rasterize(A.meshes, cam, W, H, (i) => (isInternal(A.meshes[i]!, out) ? win.id : null));
    const passes = crossings(A.aperture, cam, W, H);
    let lip = 0, holes = 0, inside = 0;
    for (let i = 0; i < gb.id.length; i++) {
      const id = gb.id[i]!;
      if (win.id[i]) { inside++; if (!id && passes[i]! % 2 === 1) holes++; }
      if (id && A.meshes[id - 1]!.mat === MAT.vermilion) lip++;
    }
    R.poses++; areas.set(`${yaw},${pitch},${roll}`, lip);
    const facing = Math.cos(rad(yaw)) * Math.cos(rad(pitch));
    if (facing > 0.35) {
      R.minLipPixels = Math.min(R.minLipPixels, lip);
      if (lip < 12) R.failures.push(`lèvres invisibles (${yaw},${pitch},${roll})`);
      const ratio = holes / Math.max(40, inside);
      R.maxHoleRatio = Math.max(R.maxHoleRatio, ratio);
      if (ratio > 0.03) R.failures.push(`percée (${yaw},${pitch},${roll}) ${ratio.toFixed(3)}`);
    }
  }
  const front = areas.get('0,0,0') ?? 1, at = (y: number, p: number, r: number): number | undefined => areas.get(`${y},${p},${r}`);
  for (const yaw of angles) for (const pitch of angles) for (const roll of angles) {
    const a = at(yaw, pitch, roll)!;
    // De face, le roulis est une rotation dans le plan de l'image : l'aire ne doit pas changer (ailleurs il précède le lacet et modifie légitimement la vue).
    if (yaw === 0 && pitch === 0) R.maxRollDrift = Math.max(R.maxRollDrift, Math.abs(a - at(0, 0, 0)!) / front);
    const mirror = at(-yaw, pitch, -roll);
    if (mirror !== undefined) R.maxMirrorDrift = Math.max(R.maxMirrorDrift, Math.abs(a - mirror) / front);
    for (const n of [at(yaw + step, pitch, roll), at(yaw, pitch + step, roll), at(yaw, pitch, roll + step)]) if (n !== undefined) R.maxStep = Math.max(R.maxStep, Math.abs(a - n) / front);
  }
  return R;
}
