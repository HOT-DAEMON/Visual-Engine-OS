import { mulberry32 } from '../../../core/prng';
import type { MouthAperture } from '../../../schema/face-mouth-ext';
import { lipWeight } from '../../deform/skin';

/** `true` si la fente est celle de l'historique (profil ≡ 1) : `mouthGeometry` ne passe alors pas par le profil, bit pour bit. */
export const apertureNeutral = (a: MouthAperture): boolean => a.span === 1 && a.shape === 0 && a.centerBias === 0.5 && a.edge === 0.5 && a.irregularity === 0 && a.local.amount === 0;

const smoothstep = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/**
 * Profil d'ouverture de la fente (0 = lèvres jointes, 1 = ouverture historique) à l'abscisse relative `u` ∈ [−1, 1] (±1 = commissures).
 *  - `span` : l'ouverture ne couvre que cette part de la largeur (les lèvres restent jointes au-delà, avec un fondu) ;
 *  - `shape` : −1 triangulaire (le centre porte tout), +1 rectangulaire (plat jusqu'aux bords), 0 elliptique (inchangé) ;
 *  - `centerBias` / `edge` : hauteur relative du centre / des bords (0,5 = neutre) ;
 *  - `irregularity` : ondulation déterministe (graine) — jamais de pointe : bornée à ±35 %.
 */
export function apertureProfile(u: number, a: MouthAperture): number {
  const x = Math.min(1, Math.abs(u));
  const span = Math.max(0.12, a.span);
  const inside = 1 - smoothstep(span * 0.82, span, x);
  // Le déplacement historique de la lèvre inférieure décroît du centre (0,88) aux commissures (0,3) : `ratio` = ce déclin, qu'on compense (rectangle) ou amplifie (triangle).
  const ratio = lipWeight(u) / lipWeight(0);
  const shaped = a.shape >= 0 ? 1 + 0.85 * a.shape * (1 / ratio - 1) : 1 + -a.shape * ((1 - x) / ratio - 1);
  const mixK = (1 + 1.4 * (a.centerBias - 0.5)) * (1 - x) + (1 + 1.4 * (a.edge - 0.5)) * x;
  const phase = mulberry32(a.seed)() * 6.283;
  const wave = a.irregularity > 0 ? 1 + 0.35 * a.irregularity * Math.sin(5.1 * u + phase) * Math.sin(Math.PI * x) : 1;
  // Ouverture LOCALE : bosse gaussienne centrée en `at` (−1…+1), de demi-largeur `width` ; −1 pince la fente, +1 la bombe. Nulle aux commissures (jamais d'ouverture au-delà).
  const loc = a.local.amount === 0 ? 1 : 1 + (a.local.amount > 0 ? 0.9 : 0.5) * a.local.amount * Math.exp(-(((u - a.local.at) / (0.14 + 0.5 * a.local.width)) ** 2)) * (1 - x ** 4);
  return Math.max(0, shaped * mixK * inside * wave * Math.max(0.3, loc));
}
