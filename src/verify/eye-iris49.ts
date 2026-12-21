import { luminance } from '../core/color';
import { irisPupilRho } from '../geometry/eye/pupil-follow';
import { emblemBase, emblemCrescent, emblemMoon, emblemRays, emblemReach, emblemStars, moonOffset } from '../render/eye/iris-emblem';
import { irisFrame, irisPalette } from '../render/eye/iris-strands';
import { lighten } from '../core/color';
import type { EyeSpec } from '../schema';
import { check, type Check } from './types';

/**
 * Passe 49 — vérification de l'EMBLÈME d'iris (`iris.detail.emblem`, réf. 45 : iris-soleil / iris-lune) : géométrie, anatomie, style. Lit les mêmes fonctions que le rendu (`emblemRays`, `emblemCrescent`, `emblemStars`, `emblemBase`).
 * Silencieuse pour un œil sans emblème. Bornes interprétées (aucune référence ne les mesure) ; chacune porte sa justification.
 */
export const IRIS49 = {
  /** Style : écart de luminance minimal entre l'emblème et l'iris pour qu'il se lise. */
  contrast: 0.08,
  /** Style : largeur de base minimale d'un rayon, en pixels de rendu (en dessous, les rayons ne font qu'un grain). */
  rayPx: 1.2,
  /** Style : épaisseur minimale du croissant à son point le plus épais, en pixels. */
  moonPx: 2,
} as const;

export function checkIris49(eye: EyeSpec, irisRx: number, ppu: number): Check[] {
  const o = eye.iris.detail?.emblem; if (!o) return [];
  const out: Check[] = []; const f = irisFrame({ x: 0, y: 0 }, 1, 1, null); const base0 = irisPalette(eye.iris.material.base); const irisL = luminance(base0.mid);
  const rhoP = irisPupilRho(eye.pupil.shape, eye.pupil.size); const b = emblemBase(o, rhoP); const R = emblemReach(o, rhoP);
  const rays = emblemRays(f, o, b, R); const moon = emblemCrescent(f, o, rhoP); const stars = emblemStars(f, o, eye.seed);
  const all = [...rays.flatMap((r) => r.pts), ...moon, ...stars.flatMap((s) => s.pts)]; const rho = (p: { x: number; y: number }): number => Math.hypot(p.x, p.y);
  out.push(check('geometry', 'emblem-finite', '==', Number(rays.length === o.rays && stars.length === o.stars && all.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y))), 1, 'un élément de l’emblème n’est pas fini, ou leur nombre ne vaut pas `rays` / `stars`'));
  out.push(check('geometry', 'emblem-inside-iris', '<=', all.length ? Math.max(...all.map(rho)) : 0, 1, 'un rayon, le croissant ou une étoile de l’emblème sort de l’iris'));
  if (rays.length) out.push(check('anatomy', 'emblem-rays-clear-of-pupil', '>=', Math.min(...rays.flatMap((r) => r.pts).map(rho)), rhoP, 'un rayon de l’emblème recouvre la pupille (les rayons naissent à son bord)'));
  if (moon.length) out.push(check('anatomy', 'emblem-moon-clear-of-pupil', '>=', Math.min(...moon.map(rho)), rhoP, 'le croissant recouvre la pupille (le cercle qui le creuse doit la contenir)'));
  if (o.rays > 1) {
    const wrap = (a: number): number => { const t = ((a % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI) - Math.PI; return Math.abs(t); };
    const dev = Math.max(...rays.map((r) => Math.max(...r.pts.map((p) => wrap(Math.atan2(p.y, p.x) - r.angle)))));
    out.push(check('anatomy', 'emblem-rays-sector', '<=', dev, Math.PI / o.rays, 'un rayon déborde de son demi-secteur et chevauche son voisin', 'warn'));
  }
  out.push(check('style', 'emblem-has-content', '>=', o.rays + o.stars + (o.disc > 0 ? 1 : 0) + (o.moon > 0 ? 1 : 0), 1, 'l’emblème ne dessine rien (ni rayon, ni disque, ni croissant, ni étoile) : paramètre orphelin', 'warn'));
  const tint = o.rayTint ?? lighten(base0.light, 0.6); const moonTint = o.moonTint ?? lighten(base0.light, 0.75);
  out.push(check('style', 'emblem-contrast', '>=', Math.max(o.rays > 0 || o.disc > 0 ? Math.abs(luminance(tint) - irisL) : 0, o.moon > 0 ? Math.abs(luminance(moonTint) - irisL) : 0), IRIS49.contrast, 'l’emblème ne contraste pas avec l’iris : il ne se lit pas', 'warn'));
  if (o.rays > 0) out.push(check('style', 'emblem-ray-px', '>=', o.rayWidth * irisRx * ppu, IRIS49.rayPx, 'les rayons font moins de 1,2 px de large à cette taille (paramètre orphelin)', 'warn'));
  if (moon.length) out.push(check('style', 'emblem-moon-px', '>=', emblemMoon(o, rhoP) * (1 + moonOffset(o) - o.moonBite) * irisRx * ppu, IRIS49.moonPx, 'le croissant fait moins de 2 px d’épaisseur à cette taille (paramètre orphelin)', 'warn'));
  return out;
}
