import { clamp, type P2 } from '../puff/kit';
import { frameAt } from './geometry';
import type { Clump } from '../hime/clump';

/**
 * BANDE DE REFLET COMMUNE À UN GROUPE DE MÈCHES (passe 32). Jusqu'en passe 31, le reflet était une lentille PAR MÈCHE : amincie vers les bords de la mèche et placée mèche par mèche. Résultat vu aux planches : un chapelet de pastilles
 * au sommet du crâne, des lozenges courts sur les côtés. Aplatir la lentille n'y changeait rien (essayé en passe 31) : le défaut n'était pas la forme de la lentille mais le fait qu'elle appartienne à UNE mèche.
 * Ici la bande appartient au GROUPE : deux courbes de la tête (bord haut `t(s) − e(s)`, bord bas `t(s) + e(s) + dent(s)`, s = abscisse dans le repère de tête) la définissent, et CHAQUE MÈCHE en découpe sa part :
 * pour chaque ligne de fibre de la mèche (abscisse transversale a ∈ [−0,94 ; 0,94]) on cherche où elle coupe le bord haut puis le bord bas. Deux mèches voisines coupent les mêmes courbes à des endroits qui se raccordent : la bande est continue
 * d'une mèche à l'autre, elle suit la courbure de chaque mèche, et ses dents de peigne (fonction de s, pas de la mèche) se prolongent sans couture. Là où l'enveloppe `e(s)` tombe à 0 (écart entre groupes), la bande s'arrête : reflets interrompus,
 * comme sur les références 50 et 28 (lus à l'œil). Une mèche dont la tangente ne s'y prête pas (Kajiya-Kay faible) ne reçoit pas sa part (décidé par l'appelant).
 * STATUT : la forme (bande perpendiculaire au sens des mèches, bord bas en peigne, ombre derrière) est MESURÉE sur 60 ; la courbe commune est DÉDUITE (ajustée sur les pics Kajiya-Kay des mèches du groupe) ; l'enveloppe (longueur des groupes) est DÉDUITE.
 */
export interface BandCurve {
  readonly t: (s: number) => number;      // courbe centrale (t en fonction de s)
  readonly half: (s: number) => number;   // demi-épaisseur (H) ; 0 = pas de bande en s
}
export interface Comb { readonly amp: number; readonly period: number; readonly phase: number }   // amp : fraction de la demi-épaisseur ; period : H en abscisse s ; phase ∈ [0, 1)
const tri = (x: number): number => { const f = ((x % 1) + 1) % 1; return f < 0.5 ? f * 2 : 2 - f * 2; };
const NA = 15;   // lignes de fibre (impair : la médiane est a = 0)
const NU = 56;   // pas le long de la mèche

/** Grille d'échantillons d'une mèche : point de chaque ligne de fibre à chaque pas. Calculée UNE fois par mèche, partagée par les trois couches (halo, reflet, cœur). */
export interface BandGrid { readonly u: readonly number[]; readonly a: readonly number[]; readonly P: readonly (readonly P2[])[] }
export function bandGrid(cl: Clump): BandGrid {
  const u: number[] = []; const fr: ReturnType<typeof frameAt>[] = []; for (let i = 0; i <= NU; i++) { const v = 0.03 + (0.94 * i) / NU; u.push(v); fr.push(frameAt(cl, v)); }
  const a: number[] = []; for (let j = 0; j < NA; j++) a.push(-0.94 + (1.88 * j) / (NA - 1));
  const P = a.map((aj) => fr.map((f) => [f.p[0] + (f.n[0] * aj * f.w) / 2, f.p[1] + (f.n[1] * aj * f.w) / 2] as P2));
  return { u, a, P };
}
const EPS = 0.0012;   // H : demi-épaisseur minimale d'une bande rendable (en dessous : aliasing)
const MAX_SPAN = 0.085;   // H : étirement maximal d'un morceau le long de la mèche. Une mèche presque PARALLÈLE à la courbe la coupe très loin le long d'elle : le morceau devenait une traînée de 0,17-0,24 H (mesuré en passe 32, extrémités de la calotte) ; au-delà de 0,085 H (≈ 2,4 × l'épaisseur du reflet) la mèche ne reçoit pas sa part

interface Cross { readonly top: P2; readonly bot: P2; readonly uTop: number; readonly uBot: number }
function crossAt(G: BandGrid, j: number, B: BandCurve, k: number, comb?: Comb): Cross | null {
  const row = G.P[j] as readonly P2[]; let top: P2 | null = null; let uTop = 0; let pf = NaN; let pg = NaN;
  for (let i = 0; i < row.length; i++) {
    const p = row[i] as P2; const s = p[0]; const e = k * B.half(s); const d = p[1] - B.t(s);
    const f = d + e; const tooth = comb ? comb.amp * e * tri(s / comb.period + comb.phase) : 0; const g = d - e - tooth;
    if (e < EPS && i > 0) { pf = f; pg = g; continue; }
    if (top === null && i > 0 && pf < 0 && f >= 0) { const w = -pf / (f - pf); const q = row[i - 1] as P2; top = [q[0] + (p[0] - q[0]) * w, q[1] + (p[1] - q[1]) * w]; uTop = (G.u[i - 1] as number) + ((G.u[i] as number) - (G.u[i - 1] as number)) * w; }
    if (top !== null && i > 0 && pg < 0 && g >= 0) { const w = -pg / (g - pg); const q = row[i - 1] as P2; const uBot = (G.u[i - 1] as number) + ((G.u[i] as number) - (G.u[i - 1] as number)) * w; const bq: P2 = [q[0] + (p[0] - q[0]) * w, q[1] + (p[1] - q[1]) * w]; if (uBot - uTop > 0.5 || Math.hypot(bq[0] - top[0], bq[1] - top[1]) > MAX_SPAN) return null; return { top, bot: bq, uTop, uBot }; }
    pf = f; pg = g;
  }
  return null;
}
/** Parts de la bande dans la mèche : un polygone par suite continue de lignes de fibre qui coupent les deux bords (≥ 3 lignes) ; [] si la mèche ne rencontre pas la bande. `k` : multiplicateur d'épaisseur (halo 2,2 ; reflet 1 ; cœur 0,42). */
export function bandPieces(G: BandGrid, B: BandCurve, k: number, comb?: Comb): P2[][] {
  const out: P2[][] = []; let run: Cross[] = [];
  const flush = (): void => { if (run.length >= 3) out.push([...run.map((c) => c.top), ...run.map((c) => c.bot).reverse()]); run = []; };
  for (let j = 0; j < NA; j++) { const c = crossAt(G, j, B, k, comb); if (c) run.push(c); else flush(); }
  flush(); return out;
}
/** Fraction u de la mèche où sa ligne centrale coupe la courbe centrale de la bande (null : pas de croisement, ou bande nulle en ce point). */
export function bandCenterU(G: BandGrid, B: BandCurve): { readonly u: number; readonly s: number } | null {
  const row = G.P[(NA - 1) >> 1] as readonly P2[]; let pd = NaN;
  for (let i = 0; i < row.length; i++) {
    const p = row[i] as P2; const d = p[1] - B.t(p[0]);
    if (i > 0 && pd < 0 && d >= 0) { const w = -pd / (d - pd); const s = (row[i - 1] as P2)[0] + (p[0] - (row[i - 1] as P2)[0]) * w; if (B.half(s) < EPS) return null; return { u: (G.u[i - 1] as number) + ((G.u[i] as number) - (G.u[i - 1] as number)) * w, s }; }
    pd = d;
  }
  return null;
}

/** Enveloppe lisse d'un groupe : somme de trois sinus (longueurs d'onde `wl`, 0,43 wl, 0,21 wl), seuillée pour que la bande existe sur une part `cover` de l'abscisse ; 0 entre les groupes, bords doux (`soft`). Déterministe en `seed`. */
export function groupEnvelope(seed: number, cover: number, wl = 0.2, soft = 0.28): (s: number) => number {
  let x = (seed * 2654435761) >>> 0; const r = (): number => { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296; };
  const ph = [r() * 6.283, r() * 6.283, r() * 6.283]; const A = [0.58, 0.3, 0.12];
  const th = 0.88 * Math.sin(Math.PI * (0.5 - clamp(cover, 0.02, 0.98)));
  return (s: number): number => { const n = A[0]! * Math.sin((6.283 * s) / wl + ph[0]!) + A[1]! * Math.sin((6.283 * s) / (wl * 0.43) + ph[1]!) + A[2]! * Math.sin((6.283 * s) / (wl * 0.21) + ph[2]!); const v = clamp((n - th) / soft + 0.5, 0, 1); return v * v * (3 - 2 * v); };   // + 0,5 : le seuil est à mi-hauteur de la rampe (env = 0,5), pas à son pied
}
/** Moindres carrés pondérés d'un polynôme de degré `deg` (0, 1 ou 2) sur des points (s, t) ; null si moins de deg + 2 points ou matrice singulière. */
export function fitCurve(pts: readonly { readonly s: number; readonly t: number; readonly w: number }[], deg: 0 | 1 | 2): ((s: number) => number) | null {
  const m = deg + 1; if (pts.length < m + 1) return null;
  const A: number[][] = Array.from({ length: m }, () => new Array(m + 1).fill(0) as number[]);
  for (const p of pts) { const pw = [1, p.s, p.s * p.s]; for (let i = 0; i < m; i++) { for (let j = 0; j < m; j++) (A[i] as number[])[j]! += p.w * pw[i]! * pw[j]!; (A[i] as number[])[m]! += p.w * pw[i]! * p.t; } }
  for (let c = 0; c < m; c++) { let piv = c; for (let r = c + 1; r < m; r++) if (Math.abs((A[r] as number[])[c]!) > Math.abs((A[piv] as number[])[c]!)) piv = r; if (Math.abs((A[piv] as number[])[c]!) < 1e-12) return null; [A[c], A[piv]] = [A[piv] as number[], A[c] as number[]];
    for (let r = 0; r < m; r++) if (r !== c) { const f = (A[r] as number[])[c]! / (A[c] as number[])[c]!; for (let k = c; k <= m; k++) (A[r] as number[])[k]! -= f * (A[c] as number[])[k]!; } }
  const co = A.map((row, i) => row[m]! / row[i]!); return (s: number): number => co[0]! + (co[1] ?? 0) * s + (co[2] ?? 0) * s * s;
}
