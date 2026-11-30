import type { HairLock } from '../../face/hair/types';
import type { RibbonProfile } from '../ribbon';
import type { HairRepresentation, Provenance, ReprAnchor, RibbonLink, SolidLink } from './types';

export const DEFAULT_ANCHOR: ReprAnchor = { eye: 'imageRight', pose: 'three-quarter', contourTolU: 0.05 };

/** Niveau 1 : la reconstruction par rubans, conservée intacte (le profil est RÉFÉRENCÉ, jamais copié : `rep.faithful === profil`). */
export function faithfulRepresentation(id: string, profile: RibbonProfile, provenance: Provenance, anchor: ReprAnchor = DEFAULT_ANCHOR): HairRepresentation {
  return { id, tiers: ['faithful'], provenance, anchor, faithful: profile, links: [] };
}

/** Niveau 2 : des mèches du moteur principal sans reconstruction par rubans (coiffure générée). */
export function proceduralRepresentation(id: string, locks: readonly HairLock[], provenance: Provenance, anchor: ReprAnchor = DEFAULT_ANCHOR): HairRepresentation {
  return { id, tiers: ['procedural'], provenance, anchor, locks, links: [] };
}

/** Niveau 3 : la reconstruction fidèle ET les mèches qui en dérivent, reliées. La couche fidèle de `base` reste la même (l'objet n'est pas touché). */
export function hybridRepresentation(base: HairRepresentation, locks: readonly HairLock[], links: readonly RibbonLink[], note: string, solidLinks: readonly SolidLink[] = []): HairRepresentation {
  if (!base.faithful) throw new Error('hybridRepresentation : la base doit porter une couche fidèle');
  return { ...base, id: `${base.id}+hybrid`, tiers: [...new Set([...base.tiers, 'hybrid' as const])], provenance: { kind: 'derived', source: base.id, note }, locks, links, ...(solidLinks.length ? { solidLinks } : {}) };
}

/** Inventaire d'un profil : ce que la restitution doit retrouver. Aucun chiffre n'est supposé : tout est compté. */
export interface Inventory {
  readonly ribbons: { readonly hair: number; readonly face: number; readonly eye: number };
  readonly solids: { readonly hair: number; readonly face: number; readonly eye: number };
  readonly tones: number;
  readonly toneRings: number;
  readonly toneHoles: number;
  readonly grays: readonly number[];
  readonly bands: number;
  readonly bandGrays: readonly number[];
  readonly protect: number;
  readonly landmarks: boolean;
  readonly gradedRibbons: number;
}
type Pt = readonly [number, number];
const inRing = (p: Pt, ring: readonly Pt[]): boolean => {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const a = ring[i] as Pt; const b = ring[j] as Pt; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c; }
  return c;
};
/** Anneaux d'une bande de ton (règle évenodd) : profondeur d'imbrication du premier point de chacun ; impaire = TROU. */
export function ringHoles(rings: readonly (readonly Pt[])[]): number {
  let holes = 0;
  rings.forEach((r, i) => { const p = r[0]; if (!p) return; const depth = rings.reduce((n, q, j) => n + (j !== i && inRing(p, q) ? 1 : 0), 0); if (depth % 2 === 1) holes++; });
  return holes;
}
const byRole = (xs: readonly { readonly role: string }[]): { hair: number; face: number; eye: number } => ({ hair: xs.filter((x) => x.role === 'hair').length, face: xs.filter((x) => x.role === 'face').length, eye: xs.filter((x) => x.role === 'eye').length });
export function inventory(P: RibbonProfile): Inventory {
  return {
    ribbons: byRole(P.ribbons), solids: byRole(P.solids), tones: P.tones.length, toneRings: P.tones.reduce((n, t) => n + t.rings.length, 0), toneHoles: P.tones.reduce((n, t) => n + ringHoles(t.rings as readonly (readonly Pt[])[]), 0),
    grays: [...P.tones].sort((a, b) => a.level - b.level).map((t) => t.gray), bands: (P.bands ?? []).length, bandGrays: (P.bands ?? []).map((b) => b.gray), protect: (P.protect ?? []).length, landmarks: !!P.landmarks,
    gradedRibbons: P.ribbons.filter((r) => !!r.g && Math.max(...r.g) > 90).length,
  };
}
