import { prng } from '../vec';
import { clamp, lerp, type P2 } from '../puff/kit';
import { hemClumps, hemPath, type Clump } from '../sheet/hem';
import { band, guidePoints, onSheet, stroke, type Sheet } from '../sheet/surface';
import { finishOf, lockSheen, type SweepFinish } from './finish';
import { LQ, PLUM } from '../repr/palette-lacquer';
import { chain, inset, lens, sample, type Cubic } from './curves';
import type { Grad, Piece } from './paint';
import type { HemCut, SweepHairSpec } from './spec';

/** Valeurs de la masse arrière (position le long du dégradé, palier). À hauteur du visage elle reste au-dessus de l'ombre profonde : sinon elle se lit comme un TROU autour des joues et des oreilles. */
export const BACK_STOPS = [[0, LQ.deep], [0.28, LQ.deep + 20], [0.55, LQ.deep + 26], [0.8, LQ.deep + 6], [1, PLUM]] as const;   // passe 52 : bordeaux franc (≈ #6a0c0c, 27 % de la réf. 05), la lumière vient des plans tournés

/** Écart (H) d'une pointe à la longueur `T` selon sa place `k` (0 = côté raie, 1 = côté balayé) pour chaque COUPE (atlas 05 §1.2 « extrémités de longueurs différentes »). */
const DROP: Record<HemCut, (k: number) => number> = {
  u: (k) => 0.04 - 0.3 * Math.sin(Math.PI * k) ** 1.5 + 0.08 * k,     // deux grands côtés, centre relevé
  v: (k) => 0.13 - 0.42 * Math.abs(2 * k - 1),                        // le centre descend le plus bas
  diagonal: (k) => -0.34 + 0.44 * k,                                  // les longueurs s'allongent vers le côté balayé
};

/** Ordonnée (H) de la base du cou : les plans clairs de la nappe ne naissent (en fondu) qu'à partir d'elle, sinon leur début dépasse des mèches avant en éclats anguleux. */
const BELOW_NECK = 1.2;

export interface BackShape { readonly ring: P2[]; readonly bands: Piece[]; readonly points: P2[]; readonly clumps: Clump[]; readonly silhouette: P2[] }

/**
 * RYTHME de l'ourlet (largeurs relatives des mèches, du côté raie au côté balayé) : UNE terminaison dominante vers le côté balayé, des moyennes, des petites. Des parts égales donnaient une rangée de crocs
 * (atlas 05 G08 « terminaisons larges et irrégulières, longueurs et courbures différentes »).
 */
const RHYTHM: Record<4 | 5, readonly number[]> = { 4: [0.8, 1.15, 1.75, 0.65], 5: [0.75, 1.2, 0.6, 1.8, 0.7] };

/**
 * CHARPENTE de la nappe arrière : deux bords (v = 0 côté BALAYÉ, ample, en S ; v = 1 côté raie, proche du corps) et un ourlet de 4 ou 5 mèches. UNE seule silhouette.
 */
function frameOf(S: SweepHairSpec, g: () => number): { sheet: Sheet; clumps: Clump[]; silhouette: P2[] } {
  const T = S.length + 0.08; const wf = S.wFar; const wn = S.wNear; const fl = S.flare; const n = g() < 0.5 ? 4 : 5;
  const x0 = -wn * 0.74; const x1 = wf * 0.9 + fl * 0.6;
  const widths = RHYTHM[n].map((v) => v * (0.85 + 0.3 * g())); const sum = widths.reduce((a, v) => a + v, 0); const mean = sum / n;
  const cuts = widths.reduce<number[]>((acc, v) => [...acc, (acc[acc.length - 1] as number) + v], [0]);   // frontières cumulées
  const lo = (widths[0] as number) / 2; const span = sum - lo - (widths[n - 1] as number) / 2;
  const kAt = (c: number): number => clamp((c - lo) / span, 0, 1);   // 0 au centre de la 1re mèche, 1 au centre de la dernière
  const tips: P2[] = widths.map((w, i) => {
    const k = kAt((cuts[i] as number) + w / 2);
    return [lerp(x0, x1, k) + (g() - 0.5) * 0.03, Math.max(T - 0.3, T + DROP[S.cut](k) + 0.11 * (w / mean - 1) + (g() - 0.5) * 0.04)] as P2;   // la plus large est aussi la plus longue ; plancher : un bout trop court se recoupait
  });
  const first = tips[0] as P2; const last = tips[n - 1] as P2;
  // les extrémités des bords restent sous la nuque : plus haut, le dernier tronçon se bouclait sur lui-même
  const inEnd: P2 = [first[0] - 0.08, Math.max(1.3, first[1] - 0.34)]; const outEnd: P2 = [last[0] + 0.07 + fl * 0.3, Math.max(1.3, last[1] - 0.3)];
  const at = (end: P2, k: number): number => 1.04 + (end[1] - 1.04) * k;
  const notches: P2[] = [inEnd, ...tips.slice(1).map((b, i) => {
    const a = tips[i] as P2; return [lerp(x0, x1, kAt(cuts[i + 1] as number)) + 0.025 + (g() - 0.5) * 0.03, Math.min(a[1], b[1]) - 0.18 - 0.22 * g()] as P2;
  }), outEnd];
  const clumps = hemClumps(notches, tips, -(0.05 + 0.02 * g()));
  const outer: Cubic[] = [[[0.27, 0.27], [0.47, 0.4], [0.4, 0.8], [0.47, 1.04]], [[0.47, 1.04], [0.51, at(outEnd, 0.35)], [outEnd[0] + 0.04, at(outEnd, 0.62)], outEnd]];
  const inner: Cubic[] = [[[-0.27, 0.27], [-0.45, 0.42], [-0.33, 0.8], [-0.37, 1.04]], [[-0.37, 1.04], [-0.39, at(inEnd, 0.35)], [inEnd[0] - 0.02, at(inEnd, 0.62)], inEnd]];
  const sheet: Sheet = { outer, inner };
  const silhouette: P2[] = [...guidePoints(inner), ...hemPath(clumps).slice(1), ...guidePoints(outer).reverse().slice(1)];
  return { sheet, clumps, silhouette };
}

/**
 * Une mèche de l'ourlet est elle-même une PETITE NAPPE (bords gauche et droit, de la racine à la pointe) : corps, flanc d'ombre et filet de lumière s'y expriment en (u, v),
 * donc rien ne peut déborder de la silhouette. Corps en retrait du contour : le trait d'encre de la nappe entière reste visible.
 */
export function clumpSheet(c: Clump, edge: { left?: boolean; right?: boolean } = {}): Sheet {
  const root: P2 = [clamp((c.left[0] + c.right[0]) * 0.36, -0.28, 0.32), Math.min(c.left[1], c.right[1]) - 0.36];   // la racine reste sous la nuque, dans la nappe
  // aux deux BOUTS de la nappe, le bord évasé est creux vu de l'intérieur : la mèche y arrive par dessous, sinon elle déborde de la silhouette
  const rise = (to: P2, outer = false): Cubic => [root, [lerp(root[0], to[0], outer ? 0.35 : 0.6), lerp(root[1], to[1], outer ? 0.6 : 0.2)], [to[0] * (outer ? 0.7 : 0.88), lerp(root[1], to[1], outer ? 1 : 0.62)], to];
  const [a, b, cc, d] = c.rightEdge;
  return { outer: [rise(c.left, edge.left), c.leftEdge], inner: [rise(c.right, edge.right), [d, cc, b, a]] };
}
function clumpPieces(c: Clump, i: number, n: number, grad: Grad): Piece[] {
  const Q = clumpSheet(c, { left: i === 0, right: i === n - 1 }); const lit = i / (n - 1);   // 0 côté raie → 1 côté balayé
  const body: P2[] = [...guidePoints(Q.outer, 20), ...guidePoints(Q.inner, 20).reverse().slice(1, -1)];
  const out: Piece[] = [
    { kind: 'back-lock', ring: inset(body, 0.0095), grad },
    { kind: 'back-lock-shade', ring: band(Q, 0.5, 1.9, 0.08, 0.34 + 0.14 * (1 - lit), 0.2, 0.7), gray: LQ.abyss, opacity: 0.22 + 0.16 * (1 - lit) },
  ];
  // chaque mèche de l'ourlet tourne vers la lumière. Le plan NAÎT sous la base du cou (transparence) : né plus haut, l'ombre du cou le tranchait en un éclat anguleux flottant dans la nappe
  const fade = 0.55 + 0.4 * lit;
  out.push({ kind: 'back-lock-light', ring: band(Q, 0.6, 1.9, 0.56, 0.68 + 0.18 * lit, 0.45, 0.85), grad: { a: [0, BELOW_NECK], b: [0, BELOW_NECK + 0.32], stops: [[0, LQ.lit - 16, 0], [1, LQ.lit - 16, fade]] } });
  if (i > 0) out.push({ kind: 'back-pli', ring: stroke(sample([[c.left[0] - 0.035, c.left[1] - 0.46], [c.left[0] + 0.012, c.left[1] - 0.3], [c.left[0] + 0.018, c.left[1] - 0.14], [c.left[0], c.left[1] + 0.006]], 18), 0.011, 1.5), gray: LQ.abyss, opacity: 0.85 });
  return out;
}

/**
 * MASSE ARRIÈRE (atlas 05 G05-G07), passe 52 : UNE grande nappe continue qui passe derrière le cou et les oreilles, s'évase en S du côté balayé et ne se divise qu'à son extrémité.
 * Elle remplace les cinq fuseaux de la passe 51, qui se lisaient comme des lames posées côte à côte. Peinte derrière la tête et le cou par le moteur (`jawBacking`).
 * `ring` = fond court sous le visage ; `silhouette` = contour entier.
 */
export function backMass(S: SweepHairSpec, g: () => number, finish: SweepFinish = finishOf()): BackShape {
  const T = S.length + 0.1; const wf = S.wFar; const wn = S.wNear;
  const { sheet, clumps, silhouette } = frameOf(S, g);
  const cb = 1.02; const xr = Math.min(0.43, wf - 0.08); const xl = -Math.min(0.41, wn - 0.05);
  const ring: P2[] = chain([[-0.3, 0.3], [-0.42, 0.45], [xl, 0.7], [xl + 0.05, cb]], [[xl + 0.05, cb], [-0.2, cb + 0.1], [0.2, cb + 0.1], [xr - 0.04, cb]], [[xr - 0.04, cb], [xr, 0.7], [0.43, 0.45], [0.3, 0.3]]);
  const lift = Math.min(1, finish.surfaces);
  const grad: Grad = { a: [0, 0.4], b: [0, T], stops: BACK_STOPS.map(([at, g]) => [at, g === PLUM ? g : Math.round(g + 5 * lift)] as const) };
  const bands: Piece[] = [
    { kind: 'back-ink', ring: silhouette, ink: true },
    { kind: 'back-body', ring: inset(silhouette, 0.0095), grad },
    // le côté EXTÉRIEUR du S prend la lumière (cuivre), le flanc côté raie reste dans l'ombre : la nappe tourne autour du corps
    { kind: 'back-turn', ring: band(sheet, 0.7, 1.95, 0.015, 0.25, 0.3, 0.8), grad: { a: [0, 1.0], b: [0, T], stops: [[0, LQ.lit, 0], [0.3, LQ.lit, 1], [0.7, LQ.lit - 14, 0.95], [1, LQ.mid, 0]] } },
    // second ruban, plus étroit, au milieu de la nappe : la lumière se lit en DEUX valeurs franches (cuivre / bordeaux), comme sur la réf. 05, et non en un rouge moyen uniforme
    { kind: 'back-turn', ring: band(sheet, 0.85, 1.93, 0.5, 0.64, 0.35, 0.85), grad: { a: [0, BELOW_NECK + 0.15], b: [0, T], stops: [[0, LQ.lit, 0], [0.4, LQ.lit - 16, 0.85], [0.75, LQ.lit - 24, 0.8], [1, LQ.mid, 0]] } },
    { kind: 'back-turn', ring: band(sheet, 1.15, 1.9, 0.035, 0.085, 0.3, 0.8), grad: { a: [0, 1.1], b: [0, 1.5], stops: [[0, LQ.halo, 0], [1, LQ.halo, 0.42]] } },
    { kind: 'back-turn', ring: band(sheet, 0.4, 1.92, 0.8, 0.98, 0.9, 0.8), gray: LQ.abyss, opacity: 0.34 },
    // deux lignes de force qui accompagnent le S, longues et fines
    { kind: 'back-flow', ring: stroke(guidePoints([[[0.36, 0.72], [0.32, 1.02], [0.45, 1.2], [0.43, 1.42]]], 24), 0.011, 1.1), gray: LQ.abyss, opacity: 0.7 },
    { kind: 'back-flow', ring: stroke(guidePoints([[[-0.3, 0.82], [-0.25, 1.1], [-0.33, 1.3], [-0.27, 1.55]]], 24), 0.009, 1), gray: LQ.abyss, opacity: 0.55 },
  ];
  clumps.forEach((c, i) => bands.push(...clumpPieces(c, i, clumps.length, grad)));
  // reflet de MÈCHE sur les pointes du dos (loi de la mèche : le long de l'axe), plus discret loin de la lumière ; grand plan clair sur le flanc externe du S
  // grands plans clairs du dos : le dégradé est calé sur la HAUTEUR PROPRE de chaque plan (il naît et meurt en fondu, aucun bord coupé)
  if (finish.surfaces > 0) for (const [ring, gray, top] of [[band(sheet, 0.8, 1.9, 0.04, 0.5, 0.25, 0.6), LQ.lit - 18, 0.55], [band(sheet, 1.0, 1.95, 0.55, 0.8, 0.5, 0.7), LQ.lit - 24, 0.6]] as const) {
    const ys = ring.map((p) => p[1]); const o = Math.min(1, top * finish.surfaces);
    bands.push({ kind: 'back-plane', group: 'back/light', ring, grad: { a: [0, Math.min(...ys)], b: [0, Math.max(...ys)], stops: [[0, gray, 0], [0.35, gray, o], [0.7, gray - 12, o * 0.7], [1, gray - 20, 0]] } });
  }
  clumps.forEach((c, i) => {
    const lit = i / (clumps.length - 1); const Q = clumpSheet(c, { left: i === 0, right: i === clumps.length - 1 });
    const spine = Array.from({ length: 4 }, (_, j) => onSheet(Q, 0.75 + 0.33 * j, 0.6)) as unknown as Cubic;
    for (const h of lockSheen(spine, 0.11, 1, finish, 0.35 + 0.5 * lit)) bands.push({ kind: 'back-lock-glint', group: 'back/sheen', ring: h.ring, gray: LQ.lit, opacity: h.opacity });
  });
  // ombre portée de la nappe AVANT sur l'arrière, le long de l'oreille et de l'épaule : elle détache les deux plans
  bands.push({ kind: 'back-cast', ring: stroke(guidePoints([[[0.39, 0.52], [0.43, 0.74], [0.31, 0.98], [0.38, 1.3]]], 24), 0.06, 0.9), gray: LQ.abyss, opacity: 0.32 });
  // ombre de la tête et du cou contre la nappe : elle ÉPOUSE la mâchoire puis le cou ; plus large, elle noircit les joues et creuse un trou autour du visage
  const low = 1.14;
  bands.push({ kind: 'neck-shade', ring: chain([[-0.29, 0.5], [-0.27, 0.86], [-0.13, low - 0.004], [0, low]], [[0, low], [0.13, low - 0.004], [0.27, 0.86], [0.29, 0.5]]),
    grad: { a: [0, 0.7], b: [0, low], stops: [[0, LQ.abyss, 0.42], [0.6, LQ.abyss, 0.32], [1, LQ.abyss, 0.02]] } });
  // mèches qui passent DERRIÈRE les joues et les oreilles : le fond est de la chevelure, avec un flux
  const seedG = prng(S.seed * 41 + 5);
  for (const [w, sn] of [[wf, 1], [wn, -1]] as const) for (let i = 0; i < 2; i++) {
    const x = sn * (0.31 + 0.045 * i + 0.012 * seedG()); const end = 1.02 + 0.1 * i; const k = Math.min(1, (w - 0.05) / 0.55);
    const path: Cubic = [[x * 0.82 * k, 0.3 + 0.07 * i], [x * 1.12 * k, 0.55], [x * 0.82 * k, 0.84], [x * 1.0 * k, end]];
    bands.push({ kind: 'back-strand', ring: lens(path, i === 1 ? 0.022 : 0.014, 1), gray: i === 1 ? LQ.mid : LQ.deep + 14, opacity: 0.55 });
  }
  return { ring, bands: bands.map((q) => (q.group || q.ink ? q : { ...q, group: `back/${BACK_ROLE[q.kind] ?? 'body'}` })), points: clumps.map((c) => c.tip), clumps, silhouette };
}
/** Sous-groupe (teintes) des pièces du dos ; par défaut : corps. */
const BACK_ROLE: Readonly<Record<string, string>> = { 'back-turn': 'light', 'back-lock-light': 'light', 'back-lock-shade': 'shade', 'back-pli': 'shade', 'back-flow': 'shade', 'back-cast': 'shade', 'neck-shade': 'shade' };
