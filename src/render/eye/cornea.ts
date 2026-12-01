import { corneaWarp, IDENTITY_WARP, type Warp } from '../../geometry/eye';
import { darken, lighten } from '../../core/color';
import { direction2D, type LightVector } from '../../lighting/light';
import { el, urlRef } from '../../core/svg';
import { edgeColor, gradientStop as stop } from '../../materials';
import type { EyeSpec } from '../../schema';
import { isFlat } from './flat-finish';
import type { Vec } from '../../geometry/eye';

/** Loi radiale de la cornée de cet œil (identité si `cornea` est null). */
export const warpOf = (eye: EyeSpec): Warp => (eye.cornea ? corneaWarp({ curvature: eye.cornea.curvature, depth: eye.cornea.depth, index: eye.cornea.index, strength: eye.cornea.refraction }) : IDENTITY_WARP);

/**
 * OPT-02 — œil EFFECTIF vu à travers la cornée : chaque paramètre RADIAL de l'iris (en fraction du rayon vrai) est remplacé par sa position apparente `warp(ρ)`. Un seul point d'entrée
 * (appelé par `resolveEye`) : le rendu ET `verifyEye` lisent donc le même œil. Reflets non touchés (ils sont sur la cornée, pas derrière). Identité EXACTE sans `cornea`.
 */
export function applyCornea(eye: EyeSpec): EyeSpec {
  if (!eye.cornea || eye.cornea.refraction <= 0) return eye;
  const w = warpOf(eye); const slope = (m: number): number => Math.max(0.5, Math.min(2, (w(Math.min(1, m + 0.05)) - w(Math.max(0, m - 0.05))) / (Math.min(1, m + 0.05) - Math.max(0, m - 0.05))));
  const d = eye.iris.detail;
  return {
    ...eye,
    pupil: { ...eye.pupil, size: w(eye.pupil.size) },
    iris: {
      ...eye.iris,
      layers: eye.iris.layers.map((l) => ({ ...l, inner: w(l.inner), outer: w(l.outer), spotRadius: l.mask === 'spot' ? l.spotRadius * slope((l.inner + l.outer) / 2) : l.spotRadius })),
      detail: d && {
        ...d,
        collarette: d.collarette && { ...d.collarette, radius: w(d.collarette.radius) },
        rainbow: d.rainbow && { ...d.rainbow, inner: w(d.rainbow.inner), outer: w(d.rainbow.outer) },
        voids: d.voids?.map((v) => ({ ...v, inner: w(v.inner), outer: w(v.outer) })),
        slits: d.slits && { ...d.slits, inner: w(d.slits.inner), outer: w(d.slits.outer) },
        arcs: d.arcs && { ...d.arcs, ringRho: w(d.arcs.ringRho) },
        embers: d.embers && { ...d.embers, ringRho: w(d.embers.ringRho) },
      },
    },
  };
}

/** Largeur relative de la zone cornéenne au-delà du limbe (la bosse est plus marquée quand la courbure monte) : définition UNIQUE, lue par le halo (03F) et la projection (03G). */
export const limbalReach = (curvature: number): number => 0.1 + 0.14 * curvature;

/** EYE-03F — transition cornéosclérale : halo de la teinte du limbe, DEHORS de l'iris (nul au-dedans). Largeur ∝ courbure (la bosse cornéenne est plus marquée). `null` si `haze` = 0. */
export function limbalHaze(eye: EyeSpec, c: Vec, rx: number, ry: number, id: string, defs: string[]): string | null {
  const co = eye.cornea; if (!co || co.haze <= 0 || isFlat(eye)) return null;   // fini flat : aucun dégradé ajouté par le moteur
  const k = limbalReach(co.curvature); const col = darken(edgeColor(eye.iris.material.base), 0.25); const inner = 1 / (1 + k);
  defs.push(el('radialGradient', { id: `${id}-haze`, cx: 0.5, cy: 0.5, r: 0.5 }, [stop(0, col, 0), stop(inner * 0.97, col, 0), stop(inner, col, 0.5 * co.haze), stop(1, col, 0)]));
  return el('ellipse', { cx: c.x, cy: c.y, rx: rx * (1 + k), ry: ry * (1 + k), fill: urlRef(`${id}-haze`) });
}

/**
 * EYE-03G — volume apparent : projection du dôme cornéen. Le dôme dépasse l'iris de `k` (même largeur que le halo 03F) ; vu de côté il s'éclaire du côté de la lumière et s'assombrit du côté opposé.
 * Construction SANS masque (le SVG whitelisté n'en a pas) : deux anneaux radiaux au profil du halo (plein au limbe, nul au bord de la cornée : aucun bord dur), l'un CLAIR décalé de δ VERS la
 * lumière, l'autre SOMBRE décalé de δ à l'OPPOSÉ. Là où un anneau s'éloigne de l'iris il est épais et franc ; là où il rentre sous l'iris (dessiné après) il est mince et faible : le modelé est donc clair
 * côté lumière, sombre à l'opposé, et neutre sur la médiatrice. δ = projection × k × rx × (0,6 + 0,4 d / 0,61) (`depth` règle le contraste), borné à 0,95 k·rx. Suit le regard et la rotation
 * (même enveloppe que le halo). `null` si `projection` = 0 ou en fini flat (aucun dégradé ajouté par le moteur).
 */
export const PROJECTION_MAX_SHIFT = 0.95;
/** Décalage δ des deux anneaux (unités locales) : source unique du rendu et de la vérification. */
export const projectionShift = (co: NonNullable<EyeSpec['cornea']>, rx: number): number => Math.min(PROJECTION_MAX_SHIFT, co.projection * (0.6 + (0.4 * co.depth) / 0.61)) * limbalReach(co.curvature) * rx;
export function corneaProjection(eye: EyeSpec, c: Vec, rx: number, ry: number, L: LightVector, id: string, defs: string[]): string | null {
  const co = eye.cornea; if (!co || co.projection <= 0 || isFlat(eye)) return null;
  const k = limbalReach(co.curvature); const inner = 1 / (1 + k); const d = direction2D(L);
  const edge = edgeColor(eye.iris.material.base); const strength = Math.min(1, co.projection);
  const delta = projectionShift(co, rx);
  const ring = (name: string, col: string, alpha: number): void => { defs.push(el('radialGradient', { id: `${id}-proj-${name}`, cx: 0.5, cy: 0.5, r: 0.5 }, [stop(0, col, 0), stop(inner * 0.97, col, 0), stop(inner, col, alpha), stop(1, col, 0)])); };
  ring('lit', lighten(edge, 0.6), 0.6 * strength); ring('dark', darken(edge, 0.3), 0.75 * strength);
  const at = (sign: 1 | -1, name: string): string => el('ellipse', { cx: +(c.x + sign * d.x * delta).toFixed(3), cy: +(c.y + sign * d.y * delta * (ry / rx)).toFixed(3), rx: rx * (1 + k), ry: ry * (1 + k), fill: urlRef(`${id}-proj-${name}`) });
  return el('g', { id: `${id}-cornea-projection` }, [at(-1, 'dark'), at(1, 'lit')]);
}
