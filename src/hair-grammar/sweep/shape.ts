import { prng } from '../vec';
import { faceHalfAt } from '../puff/puff';
import { clamp, lerp, type P2 } from '../puff/kit';
import { chain, lens, torn, type Cubic } from './curves';
import type { SweepHairSpec } from './spec';

/**
 * GÉOMÉTRIE d'une graine. Tout est construit pour un balayage vers +s puis MIROITÉ (`side`), et l'ondulation est une déformation commune à toutes les pièces (les séparations restent donc dans la nappe).
 * Contour : extérieur (pointe côté raie → dôme → pointe côté balayé), pointes du bas, bord du visage (oreille dégagée si `tuck`), lisière en arc de la tempe à la raie.
 */
export type Tone = 'under' | 'panel' | 'line' | 'glint' | 'shine' | 'rim' | 'cast';
export interface Piece { readonly tone: Tone; readonly ring: P2[] }
export interface SweepShape { readonly ring: P2[]; readonly pieces: Piece[]; readonly backing: P2[]; readonly backShade: { ring: P2[]; gray: number }[]; readonly partLine: P2[]; readonly strays: P2[][]; readonly tipPoints: P2[]; readonly shineDepths: number[] }

/** Pointes du bas : de `from` à `to`, `n` pointes courbes d'inégale longueur séparées par des creux. */
function tipsEdge(from: P2, to: P2, n: number, g: () => number, tips: P2[]): P2[] {
  const out: P2[] = []; let prev = from;
  for (let i = 0; i < n; i++) {
    const f1 = (i + 1) / n; const end: P2 = i === n - 1 ? to : [lerp(from[0], to[0], f1), lerp(from[1], to[1], f1) - 0.05 - 0.04 * g()];
    const tip: P2 = [lerp(prev[0], end[0], 0.45 + 0.2 * g()), Math.max(prev[1], end[1]) + 0.05 + 0.09 * g()];
    tips.push(tip);
    out.push(...chain([prev, [prev[0], lerp(prev[1], tip[1], 0.6)], [lerp(prev[0], tip[0], 0.7), tip[1] - 0.02], tip]).slice(1),
      ...chain([tip, [lerp(tip[0], end[0], 0.1), tip[1] - 0.05], [end[0], lerp(tip[1], end[1], 0.5)], end]).slice(1));
    prev = end;
  }
  return out;
}

/** Ourlet du fond : lobes ARRONDIS de largeur et de profondeur inégales, échantillonnés (le fond est peint en polygone : des sommets alternés se lisaient comme une scie, vu au rendu). */
function lobes(from: P2, to: P2, n: number, j: (a: number) => number): P2[] {
  const out: P2[] = []; let prev = from;
  for (let i = 0; i < n; i++) {
    const f = (i + 1) / n; const end: P2 = i === n - 1 ? to : [lerp(from[0], to[0], f + j(0.3 / n)), lerp(from[1], to[1], f) - 0.02 + j(0.02)];
    const low = Math.max(prev[1], end[1]) + 0.045 + j(0.04);
    out.push(...chain([prev, [prev[0], low], [end[0], low], end]).slice(1)); prev = end;
  }
  return out.slice(0, -1);
}

export function sweepShape(S: SweepHairSpec): SweepShape {
  const g = prng(S.seed * 313 + 9); const dt = -S.crown; const T = S.length; const p = -S.part; const hT = S.hairT;
  const wn = S.wNear; const wf = S.wFar; const tips: P2[] = [];
  const j = (a: number): number => (g() - 0.5) * a;
  // contour extérieur
  const nearLow: P2 = [-wn + 0.07, T - 0.2]; const farLow: P2 = [wf + 0.02, T - 0.1];
  const outer = chain(
    [nearLow, [-wn - 0.02, T - 0.48], [-wn + 0.02, 0.66], [-wn, 0.34]],
    [[-wn, 0.34], [-wn, 0.05], [-0.28, dt], [0.02, dt]],
    [[0.02, dt], [0.32, dt], [wf - 0.04, 0.07], [wf - 0.04, 0.4]],
    [[wf - 0.04, 0.4], [wf - 0.04, 0.72], [wf + 0.09, T - 0.46], farLow]);
  // bord du visage côté balayé : l'oreille (t 0,40-0,66) reste à découvert quand `tuck`
  const inFar: P2 = [0.25, Math.max(1.02, T - 0.28)]; const temple: P2 = [0.325, S.templeT];
  const farEdge = S.tuck
    ? chain([inFar, [0.2, 0.92], [0.24, 0.74], [0.375, 0.66]], [[0.375, 0.66], [0.43, 0.62], [0.43, 0.47], [0.36, 0.45]], [[0.36, 0.45], [0.335, 0.44], [0.335, S.templeT], temple])
    : chain([inFar, [0.19, 0.92], [0.22, 0.82], [faceHalfAt(0.68) + 0.015, 0.68]], [[faceHalfAt(0.68) + 0.015, 0.68], [0.37, 0.56], [0.355, 0.44], temple]);
  const partPt: P2 = [p, hT];
  const sweepEdge: Cubic = [temple, [0.27, 0.18 + j(0.02)], [p + 0.2, hT - 0.015], partPt];   // la nappe balaie le front en diagonale (atlas 05 §0)
  const nearTemple: P2 = [-0.325, 0.36]; const inNear: P2 = [-0.25, Math.max(1.02, T - 0.3)];
  const nearEdge = chain([partPt, [p - 0.08, hT + 0.02], [-0.31, 0.22], nearTemple], [nearTemple, [-0.355, 0.56], [-0.26, 0.76], [-0.215, 0.92]], [[-0.215, 0.92], [-0.19, lerp(0.92, inNear[1], 0.4)], [-0.235, lerp(0.92, inNear[1], 0.7)], inNear]);
  const ring: P2[] = [...outer, ...tipsEdge(farLow, inFar, S.tips, g, tips), ...farEdge.slice(1), ...chain(sweepEdge).slice(1), ...nearEdge.slice(1), ...tipsEdge(inNear, nearLow, S.tips, g, tips).slice(0, -1)];

  const P: Piece[] = []; const add = (tone: Tone, r: P2[]): void => { P.push({ tone, ring: r }); };
  // sous-couche sombre : sous la nappe frontale, derrière l'oreille, le long du cou
  add('under', lens([[p - 0.02, hT - 0.02], [p + 0.24, hT - 0.02], [0.33, 0.2], [0.36, S.templeT + 0.1]], 0.1, 0.9));
  add('under', lens([[0.34, 0.3], [0.48, 0.55], [0.2, 0.85], [0.27, T - 0.05]], 0.16, 0.75));
  add('under', lens([[p, hT + 0.02], [-0.33, 0.2], [-0.36, 0.55], [-0.2, 1.0]], 0.085, 0.9));
  add('under', lens([[-0.33, 0.62], [-0.2, 0.92], [-0.24, 1.1], [-0.29, T - 0.1]], 0.1, 0.9));
  // panneaux clairs : la nappe dominante, puis une grande surface par côté
  add('panel', lens([[p - 0.03, dt + 0.06], [0.16, -0.04], [0.42, 0.14], [wf - 0.1, 0.56]], 0.2, 0.85));
  add('panel', lens([[wf - 0.17, 0.3], [wf - 0.07, 0.62], [wf - 0.06, 0.95], [wf - 0.02, T - 0.04]], 0.13, 1));
  add('panel', lens([[p - 0.05, dt + 0.07], [-0.4, 0.08], [-wn + 0.05, 0.5], [-wn + 0.08, T - 0.14]], 0.12, 0.95));
  // séparations : lentilles fines qui suivent le flux, jamais à pas régulier
  for (let i = 0; i < S.flow; i++) {
    const f = (i + 0.5 + j(0.6)) / S.flow;
    add('line', lens([[p + 0.01, hT - 0.04 - 0.1 * f], [p + 0.3, hT - 0.13 - 0.08 * f], [lerp(0.34, wf - 0.04, f), 0.16], [lerp(0.38, wf - 0.04, f) + j(0.03), lerp(0.5, 0.92, g())]], 0.012 + 0.012 * g(), 0.8));
    const x = lerp(0.34, wf - 0.02, f); add('line', lens([[x, 0.46 + 0.2 * g()], [x - 0.03, 0.8], [x + 0.04 + j(0.04), 1.0], [x + j(0.08), T - 0.02 - 0.2 * g()]], 0.01 + 0.016 * g(), 1.1));
    const y = -lerp(0.34, wn - 0.02, f); add('line', lens([[p - 0.04, hT - 0.06 - 0.1 * f], [y + 0.05, 0.12], [y - 0.04, 0.55], [y + 0.04 + j(0.05), lerp(0.85, T - 0.14, g())]], 0.01 + 0.015 * g(), 1));
  }
  // reflets : filets le long des nappes, bande déchirée sur la calotte (l'anneau de lumière interrompu à la raie)
  add('glint', lens([[wf - 0.1, 0.5], [wf - 0.02, 0.75], [wf - 0.1, 0.95], [wf - 0.03, T - 0.2]], 0.03, 1));
  add('glint', lens([[-wn + 0.09, 0.42], [-wn + 0.03, 0.66], [-wn + 0.14, 0.9], [-wn + 0.07, T - 0.3]], 0.026, 0.9));
  add('rim', lens([[0.24, dt + 0.02], [wf - 0.08, 0.04], [wf - 0.04, 0.4], [wf - 0.015, 0.74]], 0.016, 1));
  const main = torn([[p + 0.07, dt + 0.105], [p + 0.24, dt + 0.085], [0.27, 0.055], [0.38, 0.22]], S.shine * 1.35, S.teeth, g);
  add('shine', main.ring);
  add('shine', torn([[p - 0.3, 0.16], [p - 0.22, 0.07], [p - 0.14, 0.02], [p - 0.05, dt + 0.1]], S.shine * 0.8, Math.max(3, Math.round(S.teeth / 2)), g).ring);
  add('cast', lens([[p, hT + 0.012], [p + 0.2, hT + 0.008], [0.29, 0.2], [0.33, S.templeT + 0.03]], 0.04, 0.9));

  const bl: P2 = [-0.34, T - 0.14]; const br: P2 = [wf - 0.07, T - 0.08];   // fond derrière la nuque : ourlet en lobes (`lobes`)
  const backing: P2[] = [[-0.3, 0.3], [-0.41, 0.42], [-0.42, 0.66], [-0.38, 0.95], bl, ...lobes(bl, br, S.tips + 2, j), br, [wf - 0.1, 0.66], [0.42, 0.42], [0.3, 0.3]];
  // modelé du fond : ombre de la tête derrière le cou, puis quelques coulées claires (sans elles, le fond se lisait comme une plaque unie)
  const backShade: { ring: P2[]; gray: number }[] = [
    { ring: lens([[0, 0.55], [-0.36, 0.8], [-0.24, 1.0], [0, T - 0.12]], 0.2, 1), gray: 24 }, { ring: lens([[0, 0.55], [0.36, 0.8], [0.24, 1.0], [0.02, T - 0.12]], 0.2, 1), gray: 24 },
    ...[-0.3, -0.21, 0.2, 0.3].map((x) => ({ ring: lens([[x, 0.8], [x - 0.04, 0.95 + j(0.05)], [x + 0.04, T - 0.3], [x + j(0.06), T - 0.17]], 0.035, 1.1), gray: 66 })),
  ];
  const partLine = chain([[p, hT + 0.002], [p - 0.025, hT - 0.06], [p - 0.04, 0.02], [p - 0.025, dt + 0.05]]);
  const strays = [0, 1].map((i): P2[] => {
    const a: P2 = i === 0 ? [-wn + 0.015, 0.3 + 0.2 * g()] : [wf - 0.05, 0.55 + 0.2 * g()];
    const d = i === 0 ? -1 : 1; return chain([a, [a[0] + d * 0.02, a[1] + 0.07], [a[0] + d * 0.05, a[1] + 0.13], [a[0] + d * 0.045, a[1] + 0.19]]);
  });
  // ondulation commune puis miroir
  const warp = ([s, t]: P2): P2 => { const k = clamp((t - 0.55) / 0.35, 0, 1); return [S.side * (s + S.wave * k * k * (3 - 2 * k) * Math.sin(S.waveK * (t - 0.55))), t]; };
  const W = (r: P2[]): P2[] => r.map(warp);
  return { ring: W(ring), pieces: P.map((q) => ({ tone: q.tone, ring: W(q.ring) })), backing: W(backing), backShade: backShade.map((q) => ({ ring: W(q.ring), gray: q.gray })), partLine: W(partLine), strays: strays.map(W), tipPoints: W(tips), shineDepths: main.depths };
}
