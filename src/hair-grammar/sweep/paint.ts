import type { P2 } from '../puff/kit';
import { band, crease, guideAt, onSheet, stroke, tornSheen, type Sheet } from '../sheet/surface';
import { LQ } from '../repr/palette-lacquer';
import { bez, inset, lens, type Cubic } from './curves';
import type { Frame, Tips } from './guides';
import type { SweepHairSpec } from './spec';

/**
 * PEINTURE des deux nappes, de l'arrière vers l'avant : modelé général, mèches (corps éclairé puis ombre sous la mèche suivante), plis prolongeant les creux des pointes, lisière,
 * reflet déchiré (halo puis cœur), lumière de contour, ombre portée sur la peau. Les grays sont des PALIERS de la rampe (`LQ`), la teinte vient de la palette.
 */
export interface Grad { readonly a: P2; readonly b: P2; readonly stops: readonly (readonly [number, number, number?])[] }
export interface Piece { readonly kind: string; readonly ring: P2[]; readonly gray?: number; readonly ink?: boolean; readonly opacity?: number; readonly grad?: Grad; readonly free?: boolean; readonly own?: number }

const along = (y0: number, y1: number, stops: Grad['stops']): Grad => ({ a: [0, y0], b: [0, y1], stops });

/** Grands PLANS d'une nappe (lisse en haut, atlas 05 §3 : peu de surfaces, larges) : une plage éclairée vers le bord externe, un plan d'ombre contre le bord interne, puis la séparation en mèches SEULEMENT vers les pointes. */
function planes(S: Sheet, tips: Tips, top: number, T: number, g: () => number): Piece[] {
  const out: Piece[] = [
    { kind: 'lit', ring: band(S, 0.5 + 0.2 * g(), 2.75, 0.07, 0.42 + 0.08 * g(), 0.3, 0.8), grad: along(top, T, [[0, LQ.lit + 12, 0.1], [0.35, LQ.lit + 14, 0.8], [0.65, LQ.lit, 0.45], [1, LQ.mid, 0]]) },
    { kind: 'shade', ring: band(S, 0.45, 2.99, 0.78, 1.0, 1, 0.6), grad: along(top, T, [[0, LQ.deep, 0], [0.34, LQ.deep, 0.35], [0.6, LQ.deep, 0.8], [1, LQ.deep, 0.9]]) },
  ];
  for (const n of tips.notches) {
    const u0 = 1.55 + 0.35 * g();
    out.push({ kind: 'lock-shade', ring: band(S, u0, 2.99, n.v - 0.11, n.v + 0.012, 1, 0.7), grad: along(0.9, T, [[0, LQ.deep, 0], [0.45, LQ.deep, 0.55], [1, LQ.deep, 0.85]]) },
      { kind: 'crease', ring: crease(S, u0 - 0.25, n.u, () => n.v + 0.012, 0.013 + 0.005 * g(), 1.5), gray: LQ.deep });
  }
  return out;
}

export function paintSheets(S: SweepHairSpec, F: Frame, g: () => number): { pieces: Piece[]; shineDepths: number[] } {
  const top = -S.crown; const T = S.length; const out: Piece[] = [];
  const { far, near } = F;
  out.push(...planes(near, F.nearTips, top, F.Tn, g), ...planes(far, F.farTips, top, T, g));
  // profondeur le long du visage et du cou : la face interne des longueurs tourne vers l'arrière
  out.push({ kind: 'turn', ring: band(far, 0.9, 3, 0.8, 1.02, 1, 0.45), grad: along(0.4, T, [[0, LQ.deep, 0], [0.35, LQ.deep, 0.7], [1, LQ.abyss, 0.75]]) },
    { kind: 'turn', ring: band(near, 0.45, 3, 0.8, 1.02, 1, 0.7), grad: along(0.3, F.Tn, [[0, LQ.mid, 0], [0.4, LQ.deep, 0.7], [1, LQ.abyss, 0.75]]) });
  // la nappe côté raie passe SOUS la nappe balayée : repli sombre qui part de la raie
  out.push({ kind: 'under-sweep', ring: band(near, 0, 1.3, 0.84, 1.02, 1, 0.9), grad: along(F.P[1], 0.75, [[0, LQ.deep, 0.75], [0.5, LQ.mid, 0.55], [1, LQ.deep, 0]]) });
  // reflet de MASSE (atlas 05 §4.4) : large plage douce qui suit la courbure du crâne, des deux côtés de la raie
  out.push({ kind: 'mass-light', ring: band(far, 0.2, 1.75, 0.1, 0.6, 0.25, 0.9), grad: along(top, 0.95, [[0, LQ.halo, 0.2], [0.3, LQ.halo, 0.55], [0.7, LQ.lit + 20, 0.3], [1, LQ.lit, 0]]) },
    { kind: 'mass-light', ring: band(near, 0.25, 1.6, 0.12, 0.5, 0.25, 0.9), grad: along(top, 0.95, [[0, LQ.halo, 0.1], [0.35, LQ.halo, 0.4], [1, LQ.lit, 0]]) });
  // grandes lignes du balayage (réf. : deux traits longs qui partent de la raie)
  const f1 = 0.46 + 0.1 * g();
  out.push({ kind: 'flow', ring: crease(far, 0.04, 1.3 + 0.35 * g(), (k) => f1 + 0.1 * k, 0.014, 0.8), gray: LQ.deep },
    { kind: 'flow', ring: crease(far, 0.1, 0.9 + 0.2 * g(), (k) => f1 + 0.27 + 0.08 * k, 0.009, 0.7), gray: LQ.mid },
    { kind: 'flow', ring: crease(near, 0.1, 1.5 + 0.4 * g(), (k) => 0.42 + 0.12 * k, 0.012, 1), gray: LQ.deep });
  // lisière : trait d'encre plein au milieu, fin aux deux bouts (poids de ligne variable)
  out.push({ kind: 'hem-shade', ring: band(far, 0.02, 1.35, 0.87, 1.0, 1, 0.5), gray: LQ.mid, opacity: 0.85 },
    { kind: 'hem', ring: crease(far, 0, 1.12, () => 0.992, 0.017, 1.15), ink: true },
    { kind: 'hem', ring: crease(near, 0, 1.55, () => 0.988, 0.012, 0.9), ink: true });
  // relief de la lisière : la nappe se retourne sur le front (lumière sur le bombé, puis dessous sombre), elle ne colle pas à la peau
  out.push({ kind: 'roll-light', ring: band(far, 0.55, 1.35, 0.8, 0.87, 0.4, 0.8), gray: LQ.halo, opacity: 0.45 },
    { kind: 'roll-under', ring: band(far, 0.12, 1.3, 0.935, 1.0, 1, 0.55), gray: LQ.deep, opacity: 0.9 });
  // raie : coin d'ombre effilé entre les deux implantations (jamais une ligne claire)
  out.push({ kind: 'part', ring: stroke([F.P, [F.p - 0.016, S.hairT - 0.05], [F.p - 0.028, S.hairT - 0.1], [F.p - 0.03, S.hairT - 0.15]], 0.024, 0.7), gray: LQ.deep });
  out.push(...partRoots(S, F, g));
  // reflet principal : en travers du flux, quelques grandes dents vers la racine, de longueurs très inégales (réf. 05 : forme graphique, pas une scie)
  const u0 = 0.66 + 0.08 * g();
  const main = tornSheen(far, { v0: 0.05, v1: 0.8, u: (k) => u0 - 0.3 * k, depth: S.shine * 2, teeth: S.teeth, spike: 0.17 }, g);
  out.push({ kind: 'halo', ring: main.ring, gray: LQ.halo, opacity: 0.95 });
  const core = tornSheen(far, { v0: 0.07, v1: 0.7, u: (k) => u0 - 0.01 - 0.27 * k, depth: S.shine * 1.55, teeth: S.teeth, spike: 0.15 }, g);
  out.push({ kind: 'core', ring: core.ring, gray: LQ.core });
  // fentes d'ombre qui traversent le reflet (les mèches coupent la lumière)
  { const v = 0.28 + 0.12 * g(); out.push({ kind: 'slit', ring: crease(far, u0 - 0.5, u0 + 0.12, (k) => v + 0.07 * k, 0.01, 0.9), gray: LQ.lit }); }
  // reflet côté raie : l'anneau de lumière est INTERROMPU par la raie
  out.push({ kind: 'halo', ring: stroke(Array.from({ length: 15 }, (_, i) => onSheet(near, 0.66 - 0.24 * Math.sin((Math.PI / 2) * (i / 14)), 0.07 + 0.62 * (i / 14))), S.shine * 0.3, 0.8), gray: LQ.halo, opacity: 0.85 });
  // reflets de longueur, puis lumière de contour du côté balayé (crème en haut, fondue en bas)
  out.push({ kind: 'sheen', ring: band(far, 1.55, 2.75, 0.16, 0.34, 0.4, 0.8), grad: along(0.9, T, [[0, LQ.halo, 0], [0.4, LQ.halo, 0.6], [1, LQ.halo, 0]]) },
    { kind: 'sheen', ring: band(near, 1.5, 2.6, 0.13, 0.25, 0.4, 0.8), grad: along(0.9, F.Tn, [[0, LQ.halo, 0], [0.45, LQ.halo, 0.4], [1, LQ.halo, 0]]) });
  out.push({ kind: 'rim', ring: band(far, 0.22, 2.05, 0.008, 0.062, 0.05, 0.55), grad: along(top, 1.3, [[0, LQ.halo, 0.5], [0.22, LQ.core, 0.95], [0.6, LQ.halo, 0.7], [1, LQ.lit, 0]]) });
  // ombre portée sur la peau, hors du découpage : le long de la lisière et de la joue côté raie
  const hemOf = (A: Sheet, u1: number, drop: number, inward: number): P2[] => {
    const up: P2[] = []; const low: P2[] = [];
    for (let i = 0; i <= 20; i++) { const u = (u1 * i) / 20; const q = guideAt(A.inner, u); const k = Math.sin(Math.PI * (0.06 + 0.88 * (i / 20))); up.push([q[0], q[1] - 0.006]); low.push([q[0] + inward * k, q[1] + drop * k]); }
    return [...up, ...low.reverse()];
  };
  out.push({ kind: 'cast', ring: hemOf(far, 1, 0.046, -0.006), gray: LQ.abyss, opacity: 0.14, free: true }, { kind: 'cast', ring: hemOf(far, 1, 0.012, -0.002), gray: LQ.abyss, opacity: 0.2, free: true },
    { kind: 'cast', ring: hemOf(near, 1.55, 0.012, 0.022), gray: LQ.abyss, opacity: 0.16, free: true });
  return { pieces: out, shineDepths: main.depths };
}

/** RACINES : les traits PARTENT du coin d'ombre de la raie (jamais à côté) et s'ouvrent en éventail dans la nappe : la mèche naît, se soulève, puis suit le flux. */
function partRoots(S: SweepHairSpec, F: Frame, g: () => number): Piece[] {
  const out: Piece[] = [];
  const root = (k: number): P2 => [F.p - 0.018 * k, S.hairT - 0.1 * k]; /* point du coin de raie, k = 0 à la lisière */
  for (let i = 0; i < S.roots - 1; i++) {
    const k = (i + 0.2 + 0.4 * g()) / (S.roots - 1); const a = root(k); const end = onSheet(F.far, 0.3 + 0.22 * g(), 0.82 - 0.2 * k);
    const c: Cubic = [a, [a[0] + 0.035, a[1] - 0.022], [a[0] + (end[0] - a[0]) * 0.6, end[1] - 0.035], end];
    out.push({ kind: 'root', ring: stroke(Array.from({ length: 19 }, (_, j) => bez(c, j / 18)), 0.0095 - 0.002 * i, 0.6), gray: LQ.deep });
  }
  return out;
}

/** Mèches libres : corps dégradé, arête éclairée, pli d'ombre le long de l'épine ; `clip` = leur propre contour (`own` = rang de la mèche). */
export function paintFlicks(F: Frame, T: number): Piece[] {
  return F.flicks.flatMap((q, own): Piece[] => {
    const end = q.near ? F.Tn : T; const s = q.near ? -1 : 1; const at = (u: number, d: number): P2 => { const p = bez(q.spine, u); return [p[0] + s * d, p[1]]; };
    const c = (d: number, u0: number, u1: number): Cubic => [at(u0, d), at(u0 + (u1 - u0) / 3, d), at(u0 + ((u1 - u0) * 2) / 3, d), at(u1, d * 0.2)];
    return [{ kind: 'flick', ring: inset(q.ring, 0.008), grad: { a: [0, 1.0], b: [0, end + 0.1], stops: [[0, LQ.mid], [0.45, LQ.lit - 34], [0.75, LQ.mid + 8], [1, LQ.mid - 14]] }, own },
      { kind: 'flick-shade', ring: lens(c(-q.width * 0.2, 0.05, 0.96), q.width * 0.45, 0.9), gray: LQ.deep, opacity: 0.75, own },
      { kind: 'flick-light', ring: lens(c(q.width * 0.2, 0.3, 0.92), q.width * 0.24, 1.1), gray: LQ.halo, opacity: 0.38, own }];
  });
}
