import afro from '../profiles/curly_afro_crown.ribbons.json';
import type { Accessory, Ribbon, RibbonProfile } from '../ribbon';
import type { P2 } from '../puff/kit';
import { toUV } from '../sleek/outline';
import { inset } from './curves';
import { sweepShape, type SweepShape, type Tone } from './shape';
import type { SweepHairSpec } from './spec';

/**
 * PROFIL de la famille « nappe balayée » (même contrat que les autres familles générées) : une masse pleine (l'encre du contour), la surface de base en retrait (liseré), puis les pièces, toutes DÉCOUPÉES par la silhouette
 * (aucune ne peut donc déborder sur le visage ni sur le fond) ; seule l'ombre portée sur le front vit hors du découpage.
 */
const GRAY: Record<Tone, number> = { under: 42, panel: 150, line: 40, glint: 205, shine: 240, rim: 215, cast: 30 };
const ALPHA: Partial<Record<Tone, number>> = { under: 0.92, panel: 0.85, glint: 0.8, shine: 0.55, rim: 0.75, cast: 0.22 };
export const SWEEP_BASE_GRAY = 96;
export const SWEEP_BACK_GRAY = 40;
export const SWEEP_LIMITS = { crown: [0.05, 0.2], overhang: [-0.1, 0.9], width: [0.8, 1.4], fringe: [-1, 1], side: [-1, 1.6] } as const;

/** Reflet : blanc chaud posé en transparence (réf. 05 : reflets crème) ; il reste lisible sur toute teinte, là où la rampe des cheveux plafonne à une lumière terne. */
const SHINE_FILL = '#ffe4c8';
const r4 = (x: number): number => Math.round(x * 1e4) / 1e4;
const uv = (r: readonly P2[]): (readonly [number, number])[] => r.map((p) => { const q = toUV(p[0], p[1]); return [r4(q[0]), r4(q[1])] as const; });
const area = (r: readonly (readonly [number, number])[]): number => r.reduce((a, p, i) => { const q = r[(i + 1) % r.length] as readonly [number, number]; return a + p[0] * q[1] - q[0] * p[1]; }, 0);

function stroke(line: readonly P2[], id: number, w: number, gray: number): Ribbon {
  const n = line.length - 1;
  return { id, role: 'hair', p: line.map((q, i) => { const [u, v] = toUV(q[0], q[1]); return [r4(u), r4(v), r4(Math.max(0.0012, w * (1 - i / n) ** 0.7))] as const; }), g: line.map(() => gray) };
}

export function sweepProfileOf(S: SweepHairSpec, H: SweepShape = sweepShape(S)): RibbonProfile {
  const A = afro as unknown as RibbonProfile; const ring = uv(H.ring); const solid = area(ring) > 0 ? [...ring].reverse() : ring;
  const acc: Accessory[] = [{ kind: 'sweep-base', ring: uv(inset(H.ring, 0.008)), gray: SWEEP_BASE_GRAY, crisp: true, clip: solid }];
  for (const q of H.pieces) acc.push({ kind: `sweep-${q.tone}`, ring: uv(q.ring), ...(q.tone === 'shine' ? { fill: SHINE_FILL } : { gray: GRAY[q.tone] }), crisp: true, ...(ALPHA[q.tone] !== undefined ? { opacity: ALPHA[q.tone] as number } : {}), ...(q.tone === 'cast' ? {} : { clip: solid }) });
  const ribbons = [stroke(H.partLine, 0, 0.01, 34), ...H.strays.map((s, i) => stroke(s, i + 1, 0.006, 90))];
  return { frame: A.frame, landmarks: A.landmarks, protect: A.protect, limits: SWEEP_LIMITS as never, styleLimits: { ...A.styleLimits, median: [0.3, 2.5], maxThin: [0.5, 3.5] } as never, countLimits: [3, 40], isoLimits: A.isoLimits, ribbons, solids: [{ role: 'hair', ring: solid }], tones: [], accessories: acc } as RibbonProfile;
}
export const sweepBackingOf = (H: SweepShape): (readonly [number, number])[] => uv(H.backing);
export const sweepBackingBandsOf = (H: SweepShape): { ring: (readonly [number, number])[]; gray: number }[] => H.backShade.map((q) => ({ ring: uv(q.ring), gray: q.gray }));
