import type { P2 } from '../puff/kit';
import { band, crease, guideAt, onSheet, stroke, tornSheen, type Sheet } from '../sheet/surface';
import { LQ, PLUM } from '../repr/palette-lacquer';
import { bez, lens, type Cubic } from './curves';
import { tendril } from './tendril';
import { waveLights } from './wave-light';
import type { Frame, Tips } from './guides';
import type { SweepHairSpec } from './spec';

/**
 * PEINTURE des deux nappes (passe 51, atlas 05 §0, §3.2, §4). Principe mesuré sur la référence : PEU de surfaces, très larges et lisses, des traits RARES et longs (3,8 % de pixels de bord dans la chevelure contre
 * 13,8 % à la passe 50, `scripts/hair-grammar/measure-flatness.py`). Côté balayé = lumière, côté raie = ombre quasi unie ; liseré crème continu ; bouts virant au prune. Les grays sont des PALIERS (`LQ`).
 */
export interface Grad { readonly a: P2; readonly b: P2; readonly stops: readonly (readonly [number, number, number?])[] }
export interface Piece { readonly kind: string; readonly ring: P2[]; readonly gray?: number; readonly ink?: boolean; readonly opacity?: number; readonly grad?: Grad; readonly free?: boolean; readonly own?: number }

const along = (y0: number, y1: number, stops: Grad['stops']): Grad => ({ a: [0, y0], b: [0, y1], stops });

/** Côté BALAYÉ (lumière) : un grand plan clair, le bord interne qui tourne, UN panneau dans les longueurs, des plis courts aux seules pointes. */
function litSheet(S: Sheet, tips: Tips, top: number, T: number, g: () => number): Piece[] {
  const out: Piece[] = [
    { kind: 'lit', ring: band(S, 0.45, 2.8, 0.05, 0.56 + 0.08 * g(), 0.2, 0.55), grad: along(top, T, [[0, LQ.lit + 12, 0.15], [0.3, LQ.lit + 12, 0.7], [0.7, LQ.lit + 6, 0.45], [1, LQ.lit, 0]]) },
    { kind: 'turn', ring: band(S, 0.95, 2.99, 0.82, 1.01, 1, 0.45), grad: along(0.4, T, [[0, LQ.mid, 0], [0.35, LQ.mid, 0.85], [0.75, LQ.mid - 20, 0.85], [1, PLUM, 0.95]]) },
    { kind: 'panel', ring: band(S, 1.65 + 0.2 * g(), 2.99, 0.5, 0.8, 0.8, 0.5), grad: along(0.9, T, [[0, LQ.lit - 30, 0], [0.45, LQ.mid + 20, 0.55], [1, LQ.mid - 16, 0.75]]) },
  ];
  for (const n of tips.notches) out.push({ kind: 'crease', ring: crease(S, 2.4 + 0.15 * g(), n.u, () => n.v, 0.007, 1.4), gray: LQ.mid - 26 });
  return out;
}

/** Côté de la RAIE (ombre propre) : aplat quasi uni sous la calotte, une seule reprise de lumière, la couronne reste claire. */
function shadowSheet(S: Sheet, tips: Tips, top: number, T: number, g: () => number): Piece[] {
  const out: Piece[] = [
    { kind: 'near-shadow', ring: band(S, 0.12, 2.99, 0.07, 1.02, 1, 0.3), grad: along(top, T, [[0, LQ.mid, 0], [0.16, LQ.mid + 10, 0.25], [0.34, LQ.mid + 12, 0.88], [0.75, LQ.mid - 8, 0.92], [1, PLUM, 0.92]]) },
    { kind: 'panel', ring: band(S, 0.6, 2.75, 0.16, 0.44 + 0.08 * g(), 0.3, 0.7), grad: along(0.3, T, [[0, LQ.lit - 4, 0], [0.35, LQ.lit - 6, 0.85], [0.75, LQ.lit - 24, 0.6], [1, LQ.mid, 0]]) },
    { kind: 'panel', ring: band(S, 1.3 + 0.2 * g(), 2.6, 0.24, 0.31, 0.5, 0.8), grad: along(0.6, T, [[0, LQ.halo - 20, 0], [0.45, LQ.halo - 14, 0.55], [1, LQ.lit, 0]]) },
  ];
  for (const n of tips.notches) out.push({ kind: 'crease', ring: crease(S, 2.5 + 0.15 * g(), n.u, () => n.v, 0.006, 1.4), gray: LQ.deep });
  return out;
}

export function paintSheets(S: SweepHairSpec, F: Frame, g: () => number): { pieces: Piece[]; shineDepths: number[] } {
  const top = -S.crown; const T = S.length; const out: Piece[] = [];
  const { far, near } = F;
  out.push(...shadowSheet(near, F.nearTips, top, F.Tn, g), ...litSheet(far, F.farTips, top, T, g));
  // la nappe côté raie passe SOUS la nappe balayée : repli sombre qui part de la raie
  out.push({ kind: 'under-sweep', ring: band(near, 0, 1.3, 0.8, 1.02, 1, 0.9), grad: along(F.P[1], 0.75, [[0, LQ.deep, 0.85], [0.5, LQ.deep + 14, 0.7], [1, LQ.deep, 0]]) });
  // reflet de MASSE (atlas 05 §4.4) : large plage douce qui suit la courbure du crâne, des deux côtés de la raie
  out.push({ kind: 'mass-light', ring: band(far, 0.2, 1.75, 0.08, 0.55, 0.25, 0.9), grad: along(top, 0.95, [[0, LQ.halo, 0.15], [0.3, LQ.halo, 0.42], [0.7, LQ.lit + 20, 0.25], [1, LQ.lit, 0]]) },
    { kind: 'mass-light', ring: band(near, 0.2, 1.3, 0.12, 0.55, 0.3, 0.9), grad: along(top, 0.7, [[0, LQ.lit + 22, 0.2], [0.35, LQ.lit + 14, 0.5], [1, LQ.lit, 0]]) });
  // TROIS lignes de force seulement, longues et fines (réf. : une parallèle à la lisière, une dans les longueurs, une côté raie)
  const f1 = 0.66 + 0.08 * g();
  out.push({ kind: 'flow', ring: crease(far, 0.5, 1.6 + 0.3 * g(), (k) => f1 + 0.1 * k, 0.007, 0.85), gray: LQ.mid },
    { kind: 'flow', ring: crease(far, 1.55, 2.5 + 0.2 * g(), (k) => 0.34 + 0.12 * k, 0.006, 1), gray: LQ.mid },
    { kind: 'flow', ring: crease(near, 0.9, 2.45 + 0.2 * g(), (k) => 0.52 + 0.14 * k, 0.006, 1), gray: LQ.mid - 24 });
  // lisière : trait d'encre plein au milieu, fin aux deux bouts (poids de ligne variable)
  out.push({ kind: 'hem-shade', ring: band(far, 0.02, 1.35, 0.87, 1.0, 1, 0.5), gray: LQ.mid, opacity: 0.85 },
    { kind: 'hem', ring: crease(far, 0, 1.12, () => 0.992, 0.015, 1.15), ink: true },
    { kind: 'hem', ring: crease(near, 0, 1.55, () => 0.988, 0.01, 0.9), ink: true });
  // relief de la lisière : la nappe se retourne sur le front (lumière sur le bombé, puis dessous sombre), elle ne colle pas à la peau
  out.push({ kind: 'roll-light', ring: band(far, 0.55, 1.35, 0.82, 0.87, 0.4, 0.8), gray: LQ.halo, opacity: 0.3 },
    { kind: 'roll-under', ring: band(far, 0.12, 1.3, 0.935, 1.0, 1, 0.55), gray: LQ.deep, opacity: 0.9 });
  // RAIE (atlas 05 §1.1, §6.3) : une SÉPARATION longue qui suit le dôme depuis la lisière jusqu'à l'arrière : fond d'ombre large et doux, puis trait fin ; jamais une ligne claire ni un coin
  const part: P2[] = Array.from({ length: 21 }, (_, i) => bez(partCurve(S, F), i / 20));
  out.push({ kind: 'part-shade', ring: stroke(part.map(([s, t]) => [s - 0.012, t] as P2), 0.038, 0.75), gray: LQ.mid, opacity: 0.55 }, { kind: 'part', ring: stroke(part, 0.0125, 0.6), gray: LQ.deep });
  out.push(...partRoots(S, F, g));
  const shine = mainShine(S, far, g); out.push(...shine.pieces);
  // reflet côté raie : la MÊME couronne de lumière, plus petite, interrompue par la raie (les deux éclats se répondent au même niveau du crâne)
  const nearShine = tornSheen(near, { v0: 0.1, v1: 0.66, u: (k) => shine.u0 - 0.04 - 0.24 * k + 0.07 * Math.sin(Math.PI * k), depth: S.shine * (0.6 + 0.35 * g()), teeth: 2 + Math.floor(g() * 3), spike: 0.05 + 0.08 * g() }, g);
  out.push({ kind: 'halo', ring: nearShine.ring, gray: LQ.halo, opacity: 0.66 });
  if (S.flow === 'wavy') out.push(...waveLights(S, far, near, g));
  // LISERÉ de contour (atlas 05 §4.4 « reflets de bord ») : CONTINU du sommet aux longueurs côté balayé (crème puis fondu), discret côté raie
  out.push({ kind: 'rim', ring: band(far, 0.16, 2.72, 0.004, 0.072, 0.05, 0.3), grad: along(top, T, [[0, LQ.halo + 6, 0.7], [0.14, LQ.halo + 14, 1], [0.45, LQ.halo + 4, 0.95], [0.75, LQ.halo, 0.7], [1, LQ.lit, 0]]) },
    { kind: 'rim-shade', ring: band(near, 0.2, 2.7, 0.006, 0.052, 0.05, 0.35), grad: along(top, F.Tn, [[0, LQ.halo, 0.7], [0.3, LQ.lit, 0.75], [0.7, LQ.lit - 30, 0.6], [1, LQ.mid, 0]]) });
  // ombre portée sur la peau, hors du découpage : le long de la lisière et de la joue côté raie
  const hemOf = (A: Sheet, u1: number, drop: number, inward: number): P2[] => {
    const up: P2[] = []; const low: P2[] = [];
    for (let i = 0; i <= 20; i++) { const u = (u1 * i) / 20; const q = guideAt(A.inner, u); const k = Math.sin(Math.PI * (0.06 + 0.88 * (i / 20))); up.push([q[0], q[1] - 0.006]); low.push([q[0] + inward * k, q[1] + drop * k]); }
    return [...up, ...low.reverse()];
  };
  for (const [drop, inward, opacity] of [[0.048, -0.006, 0.055], [0.032, -0.004, 0.07], [0.014, -0.002, 0.16]] as const) out.push({ kind: 'cast', ring: hemOf(far, 1, drop, inward), gray: LQ.abyss, opacity, free: true });
  out.push({ kind: 'cast', ring: hemOf(near, 1.55, 0.012, 0.022), gray: LQ.abyss, opacity: 0.16, free: true });
  if (S.tendril) out.push(...tendril(near, g));
  return { pieces: out, shineDepths: shine.depths };
}

/** REFLET principal (réf. 05) : éclair crème EN TRAVERS du flux, qui descend avec la courbure du dôme ; deux fentes d'ombre le coupent. */
function mainShine(S: SweepHairSpec, far: Sheet, g: () => number): { pieces: Piece[]; depths: number[]; u0: number } {
  const u0 = 0.74 + 0.08 * g(); const arc = (k: number): number => u0 - 0.42 * k + 0.1 * Math.sin(Math.PI * k);
  const main = tornSheen(far, { v0: 0.07, v1: 0.9, u: arc, depth: S.shine * 1.75, teeth: S.teeth, spike: 0.15 }, g);
  const core = tornSheen(far, { v0: 0.14, v1: 0.74, u: (k) => arc(k) - 0.012, depth: S.shine * 0.8, teeth: S.teeth, spike: 0.1 }, g);
  const pieces: Piece[] = [{ kind: 'halo', ring: main.ring, gray: LQ.halo, opacity: 0.85 }, { kind: 'core', ring: core.ring, gray: LQ.core, opacity: 0.9 }];
  for (const [v, w] of [[0.2 + 0.08 * g(), 0.009], [0.44 + 0.08 * g(), 0.006]] as const) pieces.push({ kind: 'slit', ring: crease(far, u0 - 0.48, u0 + 0.16, (k) => v + 0.08 * k, w, 0.9), gray: LQ.lit });
  return { pieces, depths: main.depths, u0 };
}

/** RACINES : les traits PARTENT du coin d'ombre de la raie (jamais à côté) et s'ouvrent en éventail dans la nappe : la mèche naît, se soulève, puis suit le flux. */
function partRoots(S: SweepHairSpec, F: Frame, g: () => number): Piece[] {
  const out: Piece[] = []; const part = partCurve(S, F);
  for (let i = 0; i < S.roots - 1; i++) {
    const k = (i + 0.2 + 0.4 * g()) / (S.roots - 1); const a = bez(part, 0.04 + 0.32 * k); const end = onSheet(F.far, 0.2 + 0.2 * g(), 0.82 - 0.3 * k);
    const c: Cubic = [a, [a[0] + 0.04, a[1] - 0.018], [a[0] + (end[0] - a[0]) * 0.62, end[1] - 0.03], end];
    out.push({ kind: 'root', ring: stroke(Array.from({ length: 19 }, (_, j) => bez(c, j / 18)), 0.0064 - 0.0012 * i, 0.6), gray: LQ.deep });
  }
  return out;
}

/** Courbe de la raie : de la lisière vers l'arrière du crâne, en suivant le bombé (elle reste du côté de la raie). */
export function partCurve(S: SweepHairSpec, F: Frame): Cubic {
  return [F.P, [F.p - 0.028, S.hairT - 0.075], [F.p - 0.04, 0.04], [F.Q[0] - 0.012, F.Q[1] + 0.05]];
}

/** Mèches libres : corps dégradé, arête éclairée, pli d'ombre le long de l'épine ; `clip` = leur propre contour (`own` = rang de la mèche). */
export function paintFlicks(F: Frame, T: number): Piece[] {
  return F.flicks.flatMap((q, own): Piece[] => {
    const end = q.near ? F.Tn : T; const s = q.near ? -1 : 1; const at = (u: number, d: number): P2 => { const p = bez(q.spine, u); return [p[0] + s * d, p[1]]; };
    const c = (d: number, u0: number, u1: number): Cubic => [at(u0, d), at(u0 + (u1 - u0) / 3, d), at(u0 + ((u1 - u0) * 2) / 3, d), at(u1, d * 0.2)];
    return [{ kind: 'flick', ring: q.body, grad: { a: [0, 1.0], b: [0, end + 0.1], stops: q.near ? [[0, LQ.mid - 14], [0.6, LQ.mid - 20], [1, PLUM]] : [[0, LQ.mid], [0.5, LQ.lit - 24], [0.8, LQ.mid], [1, PLUM]] }, own },
      { kind: 'flick-light', ring: lens(c(q.width * 0.22, 0.3, 0.92), q.width * 0.16, 1.1), gray: LQ.halo, opacity: q.near ? 0.22 : 0.45, own }];
  });
}
