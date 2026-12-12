import afro from '../profiles/curly_afro_crown.ribbons.json';
import type { RibbonProfile, SolidMass, ToneMass } from '../ribbon';
import type { P2 } from '../puff/kit';
import { slice } from './clump';
import { himeLook } from './look';
import { curtainClumps, himeRing, toUV } from './outline';
import type { HimeSpec } from './spec';

/**
 * PROFIL de la famille « frange en paquets + rideaux effilés » (passe 29). Même contrat que les autres familles (`RibbonProfile`) : masses pleines (encre = contour des paquets), bandes de ton (support),
 * rubans (raie, mèches de calotte, mèches folles) et pièces (la matière : `look.ts`). Les bandes de ton sont des anneaux emboîtés de la calotte comme dans les chignons jumeaux ; elles sont
 * RECOUVERTES par les masses pleines (comportement connu de toutes les familles générées : voir docs/HAIR-HIME-FAMILY.md, « tons cachés ») — la profondeur vient des pièces, pas d'elles.
 */
const area2 = (r: readonly (readonly [number, number])[]): number => { let a = 0; for (let i = 0, k = r.length - 1; i < r.length; k = i++) a += (r[k] as readonly [number, number])[0] * (r[i] as readonly [number, number])[1] - (r[i] as readonly [number, number])[0] * (r[k] as readonly [number, number])[1]; return a; };
const uv = (ring: readonly P2[]): (readonly [number, number])[] => ring.map((p) => toUV(p[0], p[1]));

/** Limites de la famille (ruban-verify). Elles étaient EMPRUNTÉES aux chignons (couronne ≥ 0,15 H, largeur ≥ 1 H, ≥ 40 rubans, trait ≥ 2 px) : fausses pour une calotte collée au crâne dont la matière est portée par les accessoires.
 * Fixées après MESURE sur 40 graines (couronne −0,008…0,025 ; débord 0,085…0,208 ; largeur 0,83…1,05 ; 25 rubans ; médiane du trait 1,47 px ; fin max 1,74 px) avec marge : elles attrapent un défaut grossier (cheveux flottants, boule, rubans absents), PAS la fidélité (provisoire : 2 références). */
export const HIME_LIMITS = { crown: [-0.05, 0.1], overhang: [0.05, 0.35], width: [0.75, 1.25], fringe: [-1, 1], side: [-1, 1] } as const;

export function himeProfile(S: HimeSpec): RibbonProfile {
  const A = afro as unknown as RibbonProfile; const ring = himeRing(S); const look = himeLook(S);
  const tones: ToneMass[] = [{ level: 1, gray: 224, k: 1, dy: 0 }, { level: 2, gray: 190, k: 0.95, dy: 0.012 }, { level: 3, gray: 154, k: 0.9, dy: 0.026 }, { level: 4, gray: 122, k: 0.85, dy: 0.04 }].map((l) => ({ level: l.level, gray: l.gray, rings: [uv(l.k === 1 ? ring : himeRing(S, l.k, l.dy))] }));
  const solids: SolidMass[] = [{ role: 'hair' as const, ring: uv(ring) }, ...curtainClumps(S).map((c) => ({ role: 'hair' as const, ring: uv(slice(c.clump, 0, 1, 1.04, 0, 0)) })).filter((m) => m.ring.length)].map((m) => ({ ...m, ring: area2(m.ring) > 0 ? [...m.ring].reverse() : m.ring }));
  return { frame: A.frame, landmarks: A.landmarks, protect: A.protect, limits: HIME_LIMITS as never, styleLimits: { ...A.styleLimits, median: [1, 2.5], maxThin: [1.2, 3.5] } as never, countLimits: [15, 200], isoLimits: A.isoLimits, ribbons: look.ribbons, solids, tones, accessories: look.accessories } as RibbonProfile;
}
