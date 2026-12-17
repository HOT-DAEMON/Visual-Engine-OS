import afro from '../profiles/curly_afro_crown.ribbons.json';
import type { RibbonProfile, SolidMass, ToneMass } from '../ribbon';
import type { P2 } from '../puff/kit';
import { slice } from '../hime/clump';
import { buildSleek, trimWall, type SleekBuild } from './build';
import { sleekLook } from './look';
import { sleekRing, toUV } from './outline';
import type { SleekSpec } from './spec';

/**
 * PROFIL de la famille « longs lisses à mèches fuselées » (passe 30). Même contrat que les autres familles générées (`RibbonProfile`) : masses pleines (encre = contour : anneau + rideaux), bandes de ton (support, recouvertes par les masses : comportement
 * connu de toutes les familles, docs/HAIR-HIME-FAMILY.md « tons cachés »), rubans (raie, mèches folles) et pièces (la matière de chaque mèche : `look.ts`). Limites de la famille : fixées par la MESURE de 40 graines dans tests/hair-sleek.test.ts (pas empruntées).
 */
const area2 = (r: readonly (readonly [number, number])[]): number => { let a = 0; for (let i = 0, k = r.length - 1; i < r.length; k = i++) a += (r[k] as readonly [number, number])[0] * (r[i] as readonly [number, number])[1] - (r[i] as readonly [number, number])[0] * (r[k] as readonly [number, number])[1]; return a; };
const uv = (ring: readonly P2[]): (readonly [number, number])[] => ring.map((p) => toUV(p[0], p[1]));
/** MESURÉES sur 60 graines du générateur (scripts/hair-grammar/_probe-limits ; tests/hair-sleek.test.ts) : volume au-dessus du crâne 0,110-0,178 H, débord −0,06…0,18 H, largeur 0,56-0,93 H, épaisseur de trait 0,63-0,83 px ; marge ≈ 15-20 %. ATTENTION : ce sont les limites de ce que le générateur produit (dôme relevé DÉDUIT), pas encore celles d'une référence mesurée — une 2e image de la famille les resserrera ou les validera. */
export const SLEEK_LIMITS = { crown: [0.08, 0.22], overhang: [-0.1, 0.25], width: [0.5, 1.1], fringe: [-1, 1], side: [-1, 1] } as const;

export function sleekProfileOf(B: SleekBuild, limits: unknown = SLEEK_LIMITS): RibbonProfile {
  const S = B.S; const A = afro as unknown as RibbonProfile; const look = sleekLook(B);
  const tones: ToneMass[] = [{ level: 1, gray: 224, k: 1, dy: 0 }, { level: 2, gray: 190, k: 0.95, dy: 0.012 }, { level: 3, gray: 154, k: 0.9, dy: 0.026 }, { level: 4, gray: 122, k: 0.85, dy: 0.04 }].map((l) => ({ level: l.level, gray: l.gray, rings: [uv(l.k === 1 ? B.ring : trimWall(S, sleekRing(S, l.k, l.dy, B.op), B.curt, l.k))] }));   // passe 38 : les masses de ton réduites suivent la paroi rognée (sinon elles affleurent en tache claire)
  const masses = [{ role: 'hair' as const, ring: uv(B.ring) }, ...[...B.curt, ...B.fork].map((c) => ({ role: 'hair' as const, ring: uv(slice(c.clump, 0, 1, 1.04, 0, 0)) })).filter((m) => m.ring.length)];   // passe 38 : les sous-mèches de la retombée fourchue ont aussi leur masse pleine
  const solids: SolidMass[] = masses.map((m) => ({ ...m, ring: area2(m.ring) > 0 ? [...m.ring].reverse() : m.ring }));
  return { frame: A.frame, landmarks: A.landmarks, protect: A.protect, limits: limits as never, styleLimits: { ...A.styleLimits, median: [0.5, 2.5], maxThin: [1, 3.5] } as never, countLimits: [3, 200], isoLimits: A.isoLimits, ribbons: look.ribbons, solids, tones, accessories: look.accessories } as RibbonProfile;
}
export const sleekProfile = (S: SleekSpec): RibbonProfile => sleekProfileOf(buildSleek(S));
