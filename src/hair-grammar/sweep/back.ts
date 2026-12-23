import { lerp, type P2 } from '../puff/kit';
import { LQ } from '../repr/palette-lacquer';
import { chain, inset, lens, type Cubic } from './curves';
import type { Piece } from './paint';
import type { SweepHairSpec } from './spec';

/**
 * MASSE ARRIÈRE (atlas 05 G05-G07) : une nappe sombre derrière la nuque, plus longue que les nappes avant, à grandes pointes courbes. Sombre derrière le cou (ombre de la tête), plus colorée là où elle s'évase.
 * Peinte derrière la tête et le cou par le moteur (`jawBacking`) : encre, corps, coulées, plis.
 */
export function backMass(S: SweepHairSpec, g: () => number): { ring: P2[]; bands: Piece[]; points: P2[] } {
  const T = S.length + 0.1; const wf = S.wFar; const wn = S.wNear; const fl = S.flare;
  const L0: P2 = [-0.3, 0.3]; const R0: P2 = [0.3, 0.3];
  const bl: P2 = [-wn + 0.04, lerp(1, T, S.nearRatio) - 0.3]; const br: P2 = [wf - 0.02, T - 0.3];
  // flancs tenus À L'INTÉRIEUR des nappes avant jusqu'à la nuque : la masse arrière ne ressort que dans les longueurs
  const left = chain([L0, [-wn + 0.11, 0.4], [-wn + 0.15, 0.72], [-wn + 0.14, 1.02]], [[-wn + 0.14, 1.02], [-wn + 0.11, 1.34], [-wn - fl * 0.6, bl[1] - 0.26], bl]);
  const xr = Math.max(wf - 0.12, 0.432); // derrière l'oreille le bord avant s'écarte jusqu'à 0,394 : le fond doit aller au-delà, sinon un liseré de décor apparaît
  const right = chain([br, [wf + fl * 0.6, br[1] - 0.26], [wf - 0.12, 1.34], [xr - 0.02, 1.02]], [[xr - 0.02, 1.02], [xr, 0.72], [xr, 0.4], R0]);
  // ourlet : trois ou quatre longues mèches en pointe, TOUTES recourbées vers le côté balayé (rythme d'un même mouvement), la plus longue décentrée ; creux profonds et inégaux
  const n = g() < 0.5 ? 3 : 4; const hem: P2[] = []; const points: P2[] = []; const notches: P2[] = []; const spines: Cubic[] = []; let prev = bl;
  const long = 1 + Math.floor(g() * (n - 2));
  for (let i = 0; i < n; i++) {
    const end: P2 = i === n - 1 ? br : [lerp(bl[0], br[0], (i + 1 + (g() - 0.5) * 0.3) / n), 1.42 + 0.14 * g()];
    const w = end[0] - prev[0];
    const low = Math.max(prev[1], end[1]) + 0.085;
    const tip: P2 = [prev[0] + w * (0.74 + 0.14 * g()), Math.max(low, lerp(bl[1], br[1], (i + 0.5) / n) + (i === long ? 0.22 + 0.06 * g() : 0.02 + 0.1 * g()))];
    const path = chain([prev, [prev[0] - w * 0.04, lerp(prev[1], tip[1], 0.5)], [tip[0] - w * 0.55, tip[1] - 0.08], tip], [tip, [tip[0] - w * 0.06, tip[1] - 0.09], [end[0] - w * 0.1, lerp(end[1], tip[1], 0.5)], end]);
    hem.push(...path.slice(1)); points.push(tip); if (i < n - 1) notches.push(end);
    spines.push([[((prev[0] + end[0]) / 2) * 0.6, 0.95], [(prev[0] + end[0]) / 2 - 0.05, 1.3], [tip[0] - w * 0.45, tip[1] - 0.34], [tip[0] - w * 0.08, tip[1] - 0.03]]);
    prev = end;
  }
  const ring: P2[] = [...left, ...hem, ...right.slice(1)];
  const g0 = { a: [0, 0.4] as P2, b: [0, T] as P2 };
  const bands: Piece[] = [
    { kind: 'back-ink', ring, ink: true },
    { kind: 'back-body', ring: inset(ring, 0.009), grad: { ...g0, stops: [[0, LQ.deep], [0.28, LQ.abyss + 8], [0.55, LQ.deep], [0.8, LQ.mid], [1, LQ.mid - 18]] } },
  ];
  // chaque mèche a son dos éclairé (dégradé qui naît sous la nuque) ; les creux remontent en plis sombres
  for (const c of spines) bands.push({ kind: 'back-light', ring: lens(c, 0.085, 1.15), grad: { ...g0, stops: [[0, LQ.mid, 0], [0.5, LQ.mid, 0.35], [0.8, LQ.lit - 24, 0.8], [1, LQ.mid, 0.3]] } });
  for (const q of notches) bands.push({ kind: 'back-crease', ring: lens([[q[0] * 0.55, 0.9], [q[0] * 0.8 - 0.04, 1.15], [q[0] + 0.035, q[1] - 0.22], [q[0], q[1] + 0.006]], 0.028, 1.5), gray: LQ.abyss });
  // ombre de la tête et du cou contre la nappe
  const low = 1.38;
  bands.push({ kind: 'neck-shade', ring: chain([[-0.31, 0.45], [-0.32, 0.9], [-0.16, low - 0.004], [0, low]], [[0, low], [0.16, low - 0.004], [0.32, 0.9], [0.31, 0.45]]),
    grad: { a: [0, 0.7], b: [0, low], stops: [[0, LQ.abyss, 0.7], [0.6, LQ.abyss, 0.5], [1, LQ.abyss, 0.1]] } });
  return { ring, bands, points };
}
