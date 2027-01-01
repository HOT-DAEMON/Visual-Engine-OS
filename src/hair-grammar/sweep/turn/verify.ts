import type { P2 } from '../../puff/kit';
import type { SweepShape } from '../shape';
import type { SweepHairSpec } from '../spec';
import { apply, cameraMatrix, headMatrix, HEAD_CENTRE, type HeadPose, type V3 } from './space';
import { hairline, skull } from './scalp';
import { hiddenByShoulders, mannequin } from './mannequin';
import { islands } from './tidy';
import { screenOf, turnSweep, type Paint } from './turn';

/**
 * CONTRÔLE D'UNE POSE (passe 53). La chevelure DEVANT la tête est pochée sur une grille (mêmes règles que le SVG : non nul, découpe), puis interrogée :
 * géométrie (coordonnées finies et bornées), anatomie (le haut du crâne tourné vers nous n'est jamais nu ; de face, le visage reste dégagé comme dans le dessin) et aire, pour la continuité d'un pas au suivant.
 */
export interface PoseReport { readonly area: number; readonly scalp: number; readonly cover: number; readonly face: number; readonly out: number; /** morceaux de chevelure détachés plus petits qu'une mèche (miettes restantes) */ readonly scraps: number; readonly bbox: readonly [number, number, number, number] }

const X0 = -2.4, Y0 = -1.8, CELL = 0.016, N = 300;

/** Pochage non nul d'un ensemble de boucles dans un masque (centres de cellules). */
function fill(mask: Uint8Array, polys: readonly (readonly P2[])[]): void {
  for (let j = 0; j < N; j++) {
    const y = Y0 + (j + 0.5) * CELL; const hits: [number, number][] = [];
    for (const p of polys) for (let i = 0; i < p.length; i++) {
      const a = p[i]!, b = p[(i + 1) % p.length]!;
      if (a[1] <= y !== b[1] <= y) hits.push([a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]), b[1] > a[1] ? 1 : -1]);
    }
    hits.sort((u, v) => u[0] - v[0]);
    let w = 0;
    for (let k = 0; k < hits.length - 1; k++) {
      w += hits[k]![1]; if (w === 0) continue;
      for (let i = Math.max(0, Math.ceil((hits[k]![0] - X0) / CELL - 0.5)); i < N && X0 + (i + 0.5) * CELL < hits[k + 1]![0]; i++) mask[j * N + i] = 1;
    }
  }
}

export function coverage(paints: readonly Paint[]): Uint8Array {
  const mask = new Uint8Array(N * N);
  for (const q of paints) {
    if ((q.opacity ?? 1) < 0.5 || (q.grad && q.grad.stops.every((s) => (s[2] ?? 1) < 0.5))) continue;
    if (!q.clip) { fill(mask, q.polys); continue; }
    const own = new Uint8Array(N * N), clip = new Uint8Array(N * N); fill(own, q.polys); fill(clip, q.clip);
    for (let i = 0; i < mask.length; i++) if (own[i] && clip[i]) mask[i] = 1;
  }
  return mask;
}

export function checkPose(S: SweepHairSpec, H: SweepShape, pose: HeadPose, lag?: HeadPose): PoseReport {
  const T = turnSweep(S, H, pose, lag ?? pose); const mask = coverage(T.front);
  let area = 0, out = 0; let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const q of [...T.back, ...T.front]) for (const p of q.polys) for (const [x, y] of p) {
    if (!Number.isFinite(x) || !Number.isFinite(y) || x < X0 || x > X0 + N * CELL || y < Y0 || y > Y0 + N * CELL) { out++; continue; }
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  // aire VUE : ce qui est devant, plus l'envers là où ni la tête ni les épaules ne le couvrent
  const under = coverage(T.back), body = new Uint8Array(N * N); fill(body, mannequin(pose).filter((m) => m.fill !== 'none').map((m) => m.ring));
  for (let i = 0; i < mask.length; i++) area += mask[i]! || (under[i]! && !body[i]!) ? 1 : 0;
  const R = headMatrix(pose), C = cameraMatrix(pose), o = pose.pivot ?? HEAD_CENTRE;
  const behind = hiddenByShoulders(pose);
  const covered = (p: V3, n: V3, min: number, within: Uint8Array = mask): number | null => {
    if (apply(C, apply(R, n))[2] < min) return null;
    const r = apply(R, [p[0] - o[0], p[1] - o[1], p[2] - o[2]]); const s = screenOf(pose, [r[0] + o[0], r[1] + o[1], r[2] + o[2]]);
    if (p[1] > 0.55 && behind(s)) return null;   // la nuque derrière les épaules n'est pas à juger
    const i = Math.floor((s.x - X0) / CELL), j = Math.floor((s.y - Y0) / CELL);
    return i >= 0 && i < N && j >= 0 && j < N ? within[j * N + i]! : 0;
  };
  const share = (list: (number | null)[]): number => { const seen = list.filter((v): v is number => v !== null); return seen.length < 6 ? -1 : seen.reduce((a, b) => a + b, 0) / seen.length; };
  // SURFACE CHEVELUE du crâne (en deçà de la lisière) : `scalp` = couverte par la chevelure, cuir chevelu compris (jamais de peau nue) ; `cover` = calotte couverte par les seules pièces dessinées
  const pieces = coverage(T.front.filter((q) => !q.kind.startsWith('scalp')));
  const scalp: (number | null)[] = [], cover: (number | null)[] = [];
  for (let a = 0; a < 2 * Math.PI; a += Math.PI / 12) for (let k = 1; k <= 8; k++) {
    const q = skull((hairline(a) - 0.04) * (k / 8), a); scalp.push(covered(q.p, q.n, 0.35));
  }
  for (let t = 0.025; t <= 0.135; t += 0.022) for (let a = 0; a < 2 * Math.PI; a += Math.PI / 12) { const q = skull(t, a); cover.push(covered(q.p, q.n, 0.35, pieces)); }
  // visage : yeux, nez, bouche (devant du mannequin)
  const face: (number | null)[] = [];
  for (let t = 0.5; t <= 0.9; t += 0.05) for (let x = -0.15; x <= 0.151; x += 0.05) face.push(covered([x, t, 0.34], [0, 0, 1], 0.6));
  const solid = (list: readonly Paint[]): P2[][] => list.filter((q) => !q.clip && !q.kind.startsWith('scalp')).flatMap((q) => q.polys);
  return { area: area * CELL * CELL, scalp: share(scalp), cover: share(cover), face: share(face), out, scraps: islands(solid(T.front), solid(T.back), mannequin(pose).filter((m) => m.fill !== 'none').map((m) => m.ring)).small, bbox: [x0, x1, y0, y1] };
}
