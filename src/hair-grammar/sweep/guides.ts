import { clamp, type P2 } from '../puff/kit';
import { guidePoints, onSheet, type Sheet } from '../sheet/surface';
import { bez, chain, type Cubic } from './curves';
import type { SweepHairSpec } from './spec';

/**
 * CHARPENTE de la coiffure : les deux nappes (guides de trois tronçons : calotte, côté, longueurs) qui CONVERGENT chacune en une grande pointe recourbée, des MÈCHES LIBRES qui s'échappent de dessous
 * (espaces négatifs), et la silhouette. Construit pour un balayage vers +s ; le miroir est appliqué par `shape.ts`.
 */
export interface Tips { readonly point: P2; readonly notches: { u: number; v: number }[] }
/** Mèche libre : contour propre, peinte SOUS sa nappe (sa racine est donc cachée) ; `spine` porte son modelé. */
export interface Flick { readonly ring: P2[]; readonly body: P2[]; readonly spine: Cubic; readonly width: number; readonly tip: P2; readonly near: boolean }
export interface Frame { readonly far: Sheet; readonly near: Sheet; readonly farTips: Tips; readonly nearTips: Tips; readonly flicks: Flick[]; readonly ring: P2[]; readonly P: P2; readonly Q: P2; readonly Tn: number; readonly p: number }

/** Plis d'une nappe : 2 frontières de mèches à des travers inégaux, qui filent jusqu'à la pointe. */
function cutsOf(g: () => number): { u: number; v: number }[] {
  return [0.3 + 0.1 * g(), 0.62 + 0.12 * g()].map((v) => ({ u: 2.55 + 0.35 * g(), v }));
}

/** Mèche libre partant de `root` (sous la nappe) et finissant en pointe franche `tip` : deux bords cubiques, largeur max `w`, recourbe `curl` vers l'extérieur (+) puis l'intérieur. */
function flick(root: P2, tip: P2, w: number, out: 1 | -1, near: boolean): Flick {
  const dy = tip[1] - root[1];
  const spine: Cubic = [root, [root[0] + out * 0.05, root[1] + dy * 0.36], [tip[0] + out * 0.13, root[1] + dy * 0.74], tip];
  const L: P2[] = []; const R: P2[] = []; const bl: P2[] = []; const br: P2[] = [];
  for (let i = 0; i <= 24; i++) {
    const u = i / 24; const p = bez(spine, u); const a = bez(spine, Math.max(0, u - 0.01)); const b = bez(spine, Math.min(1, u + 0.01)); const m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const h = (w / 2) * (1 - u ** 1.7) * Math.min(1, u / 0.34) ** 0.9; /* racine EFFILÉE : aucun bout carré si la nappe se creuse */ const n: P2 = [-(b[1] - a[1]) / m, (b[0] - a[0]) / m];
    L.push([p[0] + n[0] * h, p[1] + n[1] * h]); R.push([p[0] - n[0] * h, p[1] - n[1] * h]);
    const hb = Math.max(0, h - 0.007); bl.push([p[0] + n[0] * hb, p[1] + n[1] * hb]); br.push([p[0] - n[0] * hb, p[1] - n[1] * hb]);   // corps : bords jamais croisés (sinon pointe fourchue)
  }
  return { ring: [...L, ...R.slice(0, -1).reverse()], body: [...bl, ...br.slice(0, -1).reverse()], spine, width: w, tip, near };
}

export function sweepFrame(S: SweepHairSpec, g: () => number): Frame {
  const p = -S.part; const hT = S.hairT; const top = -S.crown; const T = S.length; const Tn = 0.9 + (T - 0.9) * S.nearRatio; const wf = S.wFar; const wn = S.wNear; const fl = S.flare;
  const P: P2 = [p, hT]; const Q: P2 = [p - 0.015, top + 0.012]; const temple: P2 = [0.332, S.templeT]; const napeF: P2 = [0.262, 1.0];
  const tipF: P2 = [wf + fl * 0.6 - 0.2 + 0.03 * g(), T]; const tipN: P2 = [-wn - fl * 0.5 + 0.2 - 0.03 * g(), Tn];
  const far: Sheet = {
    outer: [[Q, [0.17, top - 0.016 - S.lift], [wf - 0.022, 0.05 - S.lift], [wf - 0.022, 0.4]], [[wf - 0.022, 0.4], [wf - 0.03, 0.66], [wf - 0.105, 0.82], [wf - 0.065, 1.04]],
      [[wf - 0.065, 1.04], [wf - 0.014, 1.3], [wf + fl + 0.19, T - 0.26], tipF]],
    inner: [[P, [p + 0.2, hT + 0.004], [0.262, 0.262], temple], [temple, [0.37, 0.56], [0.245, 0.78], napeF],
      [napeF, [0.29, 1.3], [tipF[0] - 0.09, T - 0.3], tipF]],
  };
  const sideN: P2 = [-0.318, 0.37]; const napeN: P2 = [-0.232, 1.0];
  const near: Sheet = {
    outer: [[Q, [p - 0.17, top - 0.002], [-wn - 0.004, 0.065], [-wn, 0.4]], [[-wn, 0.4], [-wn + 0.012, 0.66], [-wn + 0.075, 0.82], [-wn + 0.05, 1.04]],
      [[-wn + 0.05, 1.04], [-wn + 0.02, 1.28], [-wn - fl * 0.8 - 0.1, Tn - 0.24], tipN]],
    inner: [[P, [p - 0.085, hT + 0.02], [-0.296, 0.24], sideN], [sideN, [-0.348, 0.56], [-0.236, 0.76], napeN],
      [napeN, [-0.25, 1.28], [tipN[0] + 0.08, Tn - 0.3], tipN]],
  };
  // mèches libres : elles naissent dans la nappe et s'en détachent ; côté balayé une ou deux, côté raie une
  const flicks: Flick[] = [];
  const from = (A: Sheet, u: number, v: number): P2 => onSheet(A, u, v);
  flicks.push(flick(from(far, 1.5 + 0.25 * g(), 0.42), [wf + fl * 0.5 - 0.1 + 0.04 * g(), T + 0.03 + 0.09 * g()], 0.17, 1, false));
  if (S.tipsFar === 3) flicks.push(flick(from(far, 1.8 + 0.2 * g(), 0.68), [tipF[0] - 0.13 - 0.04 * g(), T - 0.02 - 0.09 * g()], 0.115, 1, false));
  flicks.push(flick(from(near, 1.6 + 0.25 * g(), 0.48), [-wn - fl * 0.5 + 0.09 - 0.03 * g(), Tn + 0.04 + 0.1 * g()], 0.15, -1, true));
  // bord du visage côté balayé : avec `tuck`, le bord passe DERRIÈRE l'oreille en une seule courbe en C (oreille du moteur mesurée : s 0,27-0,37, t 0,50-0,63)
  const earPath: P2[] = S.tuck
    ? chain([temple, [0.348, 0.45], [0.392, 0.47], [0.394, 0.55]], [[0.394, 0.55], [0.396, 0.64], [0.35, 0.69], [0.308, 0.76]], [[0.308, 0.76], [0.272, 0.83], [0.255, 0.92], napeF])
    : guidePoints([far.inner[1] as Cubic]);
  const farInner: P2[] = [...guidePoints([far.inner[0] as Cubic]), ...earPath.slice(1), ...guidePoints([far.inner[2] as Cubic]).slice(1)];
  const ring: P2[] = [...guidePoints(near.outer).reverse(), ...guidePoints(far.outer).slice(1), ...farInner.reverse().slice(1), ...guidePoints(near.inner).slice(1)];
  // points doublés retirés (un segment nul fausse les normales du liseré)
  const clean = ring.filter((q, i) => { const o = ring[(i + ring.length - 1) % ring.length] as P2; return Math.hypot(q[0] - o[0], q[1] - o[1]) > 0.0015; });
  return { far, near, farTips: { point: tipF, notches: cutsOf(g) }, nearTips: { point: tipN, notches: cutsOf(g) }, flicks, ring: clean, p: clamp(p, -0.3, 0), P, Q, Tn };
}
