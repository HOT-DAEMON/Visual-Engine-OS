import afro from '../profiles/curly_afro_crown.ribbons.json';
import type { Accessory, RibbonProfile } from '../ribbon';
import type { P2 } from '../puff/kit';
import type { BackingBand } from '../repr/types';
import { LQ } from '../repr/palette-lacquer';
import { toUV } from '../sleek/outline';
import { inset } from './curves';
import { BASE_STOPS } from './paint';
import { sweepShape, type Piece, type SweepShape } from './shape';
import type { SweepHairSpec } from './spec';

/**
 * PROFIL de la famille « nappe balayée » (même contrat que les autres familles générées) : une masse pleine (l'encre du contour), la surface de base en retrait à ÉPAISSEUR VARIABLE, puis les pièces, DÉCOUPÉES par la
 * silhouette (seule l'ombre portée sur la peau vit hors du découpage).
 */
export const SWEEP_BACK_GRAY = LQ.abyss;
/** Lacet (degrés) jusqu'auquel le dessin de face de cette famille suit la tête (`repr/pose-profile.ts`) ; au-delà il reste à cette pose : à 45° l'arc de la frange se tend en une droite (constaté sur le rendu, docs/HAIR-PASS52-POSE.md). */
export const SWEEP_FOLLOW_YAW = 30;
export const SWEEP_LIMITS = { crown: [0.05, 0.2], overhang: [-0.1, 0.9], width: [0.8, 1.4], fringe: [-1, 1], side: [-1, 2.2] } as const;

const r4 = (x: number): number => Math.round(x * 1e4) / 1e4;
const uv1 = (p: P2): readonly [number, number] => { const q = toUV(p[0], p[1]); return [r4(q[0]), r4(q[1])] as const; };
const uv = (r: readonly P2[]): (readonly [number, number])[] => r.map(uv1);
const area = (r: readonly (readonly [number, number])[]): number => r.reduce((a, p, i) => { const q = r[(i + 1) % r.length] as readonly [number, number]; return a + p[0] * q[1] - q[0] * p[1]; }, 0);
const smooth = (x: number): number => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };

/** ÉPAISSEUR DU TRAIT de silhouette (H) : fine côté lumière (haut, côté balayé) et au bord du visage, plus grasse vers le bas et dans l'ombre. */
export function lineWeight(side: 1 | -1): (p: P2) => number {
  return ([s, t]: P2): number => { const w = 0.0062 + 0.0068 * smooth((t + 0.1) / 1.1) - 0.003 * smooth((t - 1.35) / 0.35); const lit = s * side > 0.2 && t < 0.45 ? 0.72 : 1; const face = Math.abs(s) < 0.34 && t > 0.1 && t < 1 ? 0.6 : Math.abs(s) < 0.42 && t > 0.42 && t < 0.78 ? 0.45 /* pourtour de l'oreille : un trait gras y dessine un trou */ : 1; return w * lit * face; };
}

const painted = (q: Piece): Pick<BackingBand, 'gray' | 'grad' | 'ink' | 'opacity' | 'group'> => ({ gray: q.gray ?? LQ.lit, ...(q.grad ? { grad: { a: uv1(q.grad.a), b: uv1(q.grad.b), stops: q.grad.stops } } : {}), ...(q.ink ? { ink: true } : {}), ...(q.opacity !== undefined ? { opacity: q.opacity } : {}), ...(q.group ? { group: q.group } : {}) });

export function sweepProfileOf(S: SweepHairSpec, H: SweepShape = sweepShape(S)): RibbonProfile {
  const A = afro as unknown as RibbonProfile; const ring = uv(H.ring); const solid = area(ring) > 0 ? [...ring].reverse() : ring;
  const base: Accessory = { kind: 'sweep-base', group: 'base/body', ring: uv(inset(H.ring, lineWeight(S.side))), crisp: true, clip: solid,
    grad: { a: uv1([0, -S.crown]), b: uv1([0, S.length]), stops: BASE_STOPS } };
  const orient = (r: (readonly [number, number])[]): (readonly [number, number])[] => (area(r) > 0 ? [...r].reverse() : r);
  const flicks = H.flicks.map((r) => orient(uv(r)));
  // ordre : mèches libres, puis l'ENCRE de la masse (elle recouvre leurs racines), puis la masse et son modelé
  const acc: Accessory[] = [
    ...H.under.map((q): Accessory => ({ kind: `sweep-${q.kind}`, ring: uv(q.ring), ...painted(q), crisp: true, clip: flicks[q.own as number] as (readonly [number, number])[] })),
    { kind: 'sweep-ink', ring: solid, ink: true, crisp: true },
    base, ...H.pieces.map((q): Accessory => ({ kind: `sweep-${q.kind}`, ring: uv(q.ring), ...painted(q), crisp: true, ...(q.free ? {} : { clip: solid }) }))];
  return { frame: A.frame, landmarks: A.landmarks, protect: A.protect, limits: SWEEP_LIMITS as never, styleLimits: { ...A.styleLimits, median: [0.3, 2.5], maxThin: [0.5, 3.5] } as never, countLimits: [0, 40], isoLimits: A.isoLimits, ribbons: [], solids: [{ role: 'hair', ring: solid }, ...flicks.map((r) => ({ role: 'hair' as const, ring: r }))], tones: [], accessories: acc } as RibbonProfile;
}
export const sweepBackingOf = (H: SweepShape): (readonly [number, number])[] => uv(H.backing);
/** Modelé du fond : chaque détail est découpé à la silhouette de la nappe (un trait qui finissait entre deux mèches de l'ourlet ressortait sous la coiffure). */
export const sweepBackingBandsOf = (H: SweepShape): BackingBand[] => { const hold = uv(H.backSilhouette); return H.backShade.map((q) => ({ ring: uv(q.ring), ...painted(q), ...(q.kind === 'back-ink' ? {} : { clip: hold }) })); };
