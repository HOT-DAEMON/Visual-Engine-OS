import type { P2 } from '../puff/kit';
import type { FinishInput } from '../sweep/finish';
import { sampleSweepHair } from '../sweep/spec';
import { sweepShape } from '../sweep/shape';
import { place } from '../sweep/turn/hang';
import { headMatrix, HEAD_CENTRE, lift, section, shellOf, type Side, type V3 } from '../sweep/turn/space';
import { stiffnessAlong, type Chain, type HairSource } from './source';
import { GRAVITY, type Local, type World } from './spaces';
import { chainsOf, type SimState } from './solver';

/**
 * LA CHEVELURE DESSINÉE comme source du contrat. Les fils guides sont des colonnes du dessin 2D (position relative constante dans la largeur), devant et derrière. La cible est la retombée DÉJÀ dessinée par la rotation
 * (`sweep/turn/hang.ts`, gravité du monde comprise). La simulation ne redessine rien : elle donne à chaque point du dessin un ÉCART à la cible, interpolé entre les guides. Écart nul ⇒ le dessin, exactement.
 */
export const COLUMNS = [-1, -0.66, -0.33, 0, 0.33, 0.66, 1] as const;
const ROOT_T = 0.08;
const ROW = 0.1;

const spline = (a: number, b: number, c: number, d: number, t: number): number => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));

export type Displacement = (at: P2, side: Side) => V3;
export interface SweepSource extends HairSource { readonly seed: number; readonly displacement: (state: SimState) => Displacement | undefined }

export function sweepSource(seed: number, finish: FinishInput = {}): SweepSource {
  const S = sampleSweepHair(seed); const H = sweepShape(S, finish); const shell = shellOf([H.ring, H.backSilhouette]);
  const rows = Math.max(2, Math.ceil((shell.bottom - ROOT_T) / ROW) + 1); const step = (shell.bottom - ROOT_T) / (rows - 1);
  const sides: readonly Side[] = [1, -1];
  const ats: { at: P2; side: Side }[][] = sides.flatMap((side) => COLUMNS.map((u) => Array.from({ length: rows }, (_, j) => { const t = ROOT_T + j * step; const q = section(shell, t, side); return { at: [q.c + q.a * u, t] as P2, side }; })));
  const chains: Chain[] = ats.map((c, i) => { const rest = c.map(({ at, side }) => lift(shell, at, side) as Local); return { id: `${i < COLUMNS.length ? 'devant' : 'dos'}-${i % COLUMNS.length}`, rest, hz: stiffnessAlong(rest) }; });
  const links: [number, number, number, number][] = [];
  const W = COLUMNS.length;
  for (let j = 1; j < rows; j++) {
    for (const base of [0, W]) for (let c = 0; c + 1 < W; c++) links.push([base + c, j, base + c + 1, j]);
    links.push([0, j, W, j], [W - 1, j, 2 * W - 1, j]);                        // les bords du dessin : devant et dos s'y rejoignent
  }
  const target = (pose: Parameters<HairSource['target']>[0]) => {
    const R = headMatrix(pose), pivot = pose.pivot ?? HEAD_CENTRE;
    return { chains: ats.map((c) => c.map(({ at, side }) => place(shell, at, side, R, R, pivot).p as World)), carried: GRAVITY };
  };
  const src: HairSource = { kind: 'dessin-2d', chains, links, target };
  const displacement = (state: SimState): Displacement | undefined => {
    const { points, target: t } = chainsOf(src, state);
    let most = 0;
    const d = points.map((c, i) => c.map((p, j) => { const q = t[i]![j]!; const e: V3 = [p[0] - q[0], p[1] - q[1], p[2] - q[2]]; most = Math.max(most, Math.abs(e[0]), Math.abs(e[1]), Math.abs(e[2])); return e; }));
    if (most < 1e-6) return undefined;
    // deux passes de lissage le long des fils : la déformation du dessin n'a pas de coude
    for (let pass = 0; pass < 2; pass++) for (const c of d) { const o = c.map((v) => v); for (let j = 1; j + 1 < c.length; j++) c[j] = [0, 1, 2].map((e) => (o[j - 1]![e]! + 2 * o[j]![e]! + o[j + 1]![e]!) / 4) as unknown as V3; }
    return (at, side) => {
      const y = Math.max(ROOT_T, Math.min(shell.bottom, at[1])); const q = section(shell, y, side);
      const u = Math.max(-1, Math.min(1, (at[0] - q.c) / q.a));
      let c = 0; while (c < W - 2 && u > COLUMNS[c + 1]!) c++;
      const fc = (u - COLUMNS[c]!) / (COLUMNS[c + 1]! - COLUMNS[c]!);
      const r = (y - ROOT_T) / step; const j = Math.min(rows - 2, Math.floor(r)); const fr = r - j;
      const base = side > 0 ? 0 : W; const pick = (i: number) => d[base + Math.max(0, Math.min(W - 1, i))]!;
      // Catmull-Rom dans les deux sens (dérivée continue d'une case à la suivante)
      return [0, 1, 2].map((e) => { const row = (k: number): number => { const m = Math.max(0, Math.min(rows - 1, k)); return spline(pick(c - 1)[m]![e]!, pick(c)[m]![e]!, pick(c + 1)[m]![e]!, pick(c + 2)[m]![e]!, fc); }; return spline(row(j - 1), row(j), row(j + 1), row(j + 2), fr); }) as unknown as V3;
    };
  };
  return { ...src, seed, displacement };
}
