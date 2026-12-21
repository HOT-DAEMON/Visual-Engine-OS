import { prng } from '../vec';
import { clamp, type P2 } from '../puff/kit';
import { faceHalfAt } from '../puff/puff';
import { at, slice, widthAt, type Clump } from '../hime/clump';
import { selfCrossings } from '../buns/verify';
import { normalAt } from '../strand/geometry';
import { widthAt as opsWidth, type WidthOp } from '../width-program';
import type { Lock } from './outline';
import type { SleekSpec } from './spec';

/**
 * MÈCHE EN LAME À LARGEUR VARIABLE (passe 45). Jusqu'ici toute mèche de `sleek` était un fuseau SYMÉTRIQUE à profil unique (`makeLock` : racine, pic à 0,28, queue) : trente mèches de la même silhouette, d'où l'impression de blocs plaqués.
 * Constat sur les références (gros plans de la 04, docs/HAIR-PASS45-MEASURE.md) : une mèche est une LAME — un bord long et net, l'autre qui se creuse et se renfle — et sa largeur varie le long de la mèche (étranglement avant qu'elle se divise).
 * Ici : la grammaire de largeur existante (`width-program.ts`, `bulge` / `pinch`, jusque-là réservée au ruban 3D) module la largeur ; un des deux bords garde EXACTEMENT celui du fuseau de base (`side`), l'autre porte toute la variation. Le chemin central se décale de (w0 − w1) / 2 du côté fixe.
 * Racine et pointe sont intactes (enveloppe nulle aux deux bouts) : la mèche naît au même endroit, finit au même endroit, garde son bout (aiguille, lame ou coupé). Un seul tirage `g` par mèche, dans un flux propre : aucune graine antérieure ne bouge.
 * STATUT : forme de lame et étranglement OBSERVÉS sur 04 (à l'œil, zooms ×3) ; amplitudes DÉDUITES (aucune largeur le long d'une mèche n'est mesurée sur pixels : mèches superposées noir sur noir) ; part des bouts DÉDUITE de « ni toutes aiguës ni toutes arrondies » (atlas 04 § 2.3).
 */
export interface BladeSpec { readonly edge: number; readonly bulge: number; readonly pinch: number; readonly needle: number; readonly cut: number }
export const BLADE_RANGES = { edge: [0.55, 0.95], bulge: [0.18, 0.42], pinch: [0.25, 0.5], needle: [0.16, 0.3], cut: [0.12, 0.2] } as const;
export const BLADE_MAXW = 0.19;   // H : plafond de la vérification « paquet, pas une mèche » (verify.ts : 0,2)
export type TipKind = 'needle' | 'blade' | 'cut';
type R = readonly [number, number];

export function sampleBlade(seed: number): BladeSpec {
  const g = prng(seed * 6007 + 4999); const u = (r: R): number => r[0] + g() * (r[1] - r[0]); const K = BLADE_RANGES;
  return { edge: u(K.edge), bulge: u(K.bulge), pinch: u(K.pinch), needle: u(K.needle), cut: u(K.cut) };
}
export const pickTip = (B: BladeSpec, g: () => number): TipKind => { const r = g(); return r < B.needle ? 'needle' : r < B.needle + B.cut ? 'cut' : 'blade'; };

/** Paramètres de bout de `makeLock` pour une classe de bout. `tail0` = queue nominale de la famille (H). */
export function tipOpts(kind: TipKind, tail0: number, g: () => number, sg: 1 | -1): { tail: number; hook: number; tipW?: number; tipShape?: number } {
  if (kind === 'needle') return { tail: clamp(tail0 * (1.4 + 0.6 * g()), 0.1, 0.3), hook: sg * (0.004 + 0.012 * g()) };
  if (kind === 'cut') return { tail: tail0 * (0.35 + 0.15 * g()), hook: 0, tipW: 0.2 + 0.15 * g(), tipShape: 2.4 };
  return { tail: tail0 * (0.5 + 0.2 * g()), hook: sg * (g() - 0.3) * 0.018 };   // lame : le panneau reste large presque jusqu'au bout (coupe oblique), il ne devient pas un triangle (constaté au rendu : triangles de peau de 0,16 H entre les panneaux)
}

/** Opérations de largeur d'une mèche : un renflement du corps ; si la mèche va se diviser, un étranglement avant la division (les sous-mèches reprennent la largeur perdue). */
export function bladeOps(B: BladeSpec, g: () => number, split: boolean): WidthOp[] {
  const ops: WidthOp[] = [{ kind: 'bulge', at: 0.3 + 0.2 * g(), span: 0.28 + 0.14 * g(), gain: B.bulge * (0.5 + g()) }];
  if (split || g() < 0.3) ops.push({ kind: 'pinch', at: 0.6 + 0.14 * g(), span: 0.12 + 0.08 * g(), depth: B.pinch * (0.6 + 0.8 * g()) });
  return ops;
}

const sm = (x: number): number => { const k = clamp(x, 0, 1); return k * k * (3 - 2 * k); };
/** `cl` remodelée : largeur × profil des opérations (enveloppe 0 aux deux bouts), bord `side` du fuseau de base conservé à la part `edge` près. Plafond `BLADE_MAXW`. */
export function bladeClump(cl: Clump, ops: readonly WidthOp[], side: 1 | -1, edge: number): Clump {
  const n = cl.c.length - 1; const c: P2[] = []; const w: number[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n; const env = sm(u / 0.2) * (1 - sm((u - 0.88) / 0.12)); const f = 1 + (opsWidth(ops, u, () => 1) - 1) * env;
    const w0 = cl.w[i] as number; const w1 = Math.max(0, Math.min(w0 * f, Math.max(w0, BLADE_MAXW))); const p = cl.c[i] as P2; const nm = normalAt(cl, i); const d = (side * edge * (w0 - w1)) / 2;
    w.push(w1); c.push([p[0] + nm[0] * d, p[1] + nm[1] * d]);
  }
  return { c, w, len: cl.len };
}

/** Contour simple, aussi à l'élargissement 1,04 de la masse pleine (même exigence que `outline.ts`). */
export const simpleLock = (cl: Clump): boolean => selfCrossings(slice(cl, 0, 1, 1, 0, 0) as P2[]) === 0 && selfCrossings(slice(cl, 0, 1, 1.04, 0, 0) as P2[]) === 0;
/** Point le plus bas (t maximal, H) du contour d'une mèche. */
export const lowestT = (cl: Clump): number => { let m = -Infinity; for (const p of slice(cl, 0, 1, 1, 0, 0)) m = Math.max(m, p[1]); return m; };
/** Excès maximal (H) du contour sous un plafond qui dépend de l'abscisse (le contour d'une mèche latérale entre aussi dans la zone centrale). */
export const capExcess = (cl: Clump, cap: (s: number) => number): number => { let m = -Infinity; for (const p of slice(cl, 0, 1, 1, 0, 0)) m = Math.max(m, p[1] - cap(p[0])); return m; };
const scaleOps = (ops: readonly WidthOp[], k: number): WidthOp[] => ops.map((o) => (o.kind === 'bulge' ? { ...o, gain: o.gain * k } : o.kind === 'pinch' ? { ...o, depth: o.depth * k } : o));
/** Lame au contour garanti simple : pleine amplitude, demi-amplitude, sinon la mèche de base. */
export function bladeSafe(cl: Clump, ops: readonly WidthOp[], side: 1 | -1, edge: number): Clump {
  for (const k of [1, 0.5]) { const b = bladeClump(cl, scaleOps(ops, k), side, edge); if (simpleLock(b)) return b; }
  return cl;
}
/** `make(dt)` construit la mèche dont la pointe est remontée de `dt` : on remonte jusqu'à ce que le contour ne descende pas sous `cap` (la largeur de bout et le crochet descendent au-delà de la pointe nominale : constaté, bord à 0,44-0,46 H sur les yeux). */
export function fitCap(make: (dt: number) => Clump, cap: (s: number) => number): Clump {
  let dt = 0; let cl = make(0); for (let i = 0; i < 5; i++) { const ex = capExcess(cl, cap); if (ex <= 0) break; dt += ex + 0.002; cl = make(dt); } return cl;
}

/** Dépassement (H) du bord intérieur d'un rideau sur la zone du visage (même règle que `verifySleek` : bord intérieur ≥ 0,75 de la demi-largeur du visage). > 0 = violation. */
export function faceNeed(cl: Clump, jawT: number): number {
  let m = 0; for (let i = 10; i <= 20; i++) { const u = i / 20; const q = at(cl, u); if (q[1] < jawT || q[1] > 1) continue; m = Math.max(m, 0.75 * faceHalfAt(Math.min(1, q[1])) - (Math.abs(q[0]) - widthAt(cl, u) / 2)); }
  return m;
}

/** Mèches `locks` remodelées en lames (rideaux, sous-mèches) ; `amp` met l'amplitude à l'échelle (0,45 pour les rideaux : constaté au rendu, pleine amplitude = rideau « boudiné », aspect de tresse). Le bord fixe est de préférence le bord INTÉRIEUR (côté visage : le dégagement est conservé par construction) ; si la lame empiète quand même, essais à demi-amplitude puis mèche d'origine. */
export function bladeLocks<T extends Lock>(S: SleekSpec, locks: readonly T[], salt: number, split: boolean, amp = 1): T[] {
  const B = S.blade45; if (!B) return [...locks];
  const g = prng(S.seed * 9631 + salt);
  return locks.map((L) => {
    const side: 1 | -1 = g() < 0.75 ? L.sg : (-L.sg as 1 | -1); const ops = bladeOps(B, g, split); const e = B.edge * (0.8 + 0.2 * g());
    for (const k of [1, 0.5]) {
      const cl = bladeClump(L.clump, scaleOps(ops, k * amp), side, e); if (simpleLock(cl) && faceNeed(cl, S.jawT) <= Math.max(0, faceNeed(L.clump, S.jawT)) + 1e-4) return { ...L, clump: cl };
    }
    return L;
  });
}
