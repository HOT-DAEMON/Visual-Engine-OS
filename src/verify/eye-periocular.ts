import { caruncleOf, lowerLidGeometry, plicaOf, type Frame, type OpeningGeometry, type Vec } from '../geometry/eye';
import { caruncleTipX } from '../geometry/eye/caruncle-body';
import { signedDepth } from '../geometry/eye/lash-clearance';
import { limbalReach, projectionShift } from '../render/eye/cornea';
import type { EyeSpec } from '../schema';
import { check, type Check } from './types';

/**
 * COUCHE « PÉRIOCULAIRE » (passe 25) de la vérification d'un œil : paupière inférieure (EYE-01C / 01F), plica semilunaris (EYE-02D) et projection cornéenne (EYE-03G). Calculée avec les MÊMES
 * fonctions que le rendu (`lowerLidGeometry`, `plicaOf`, `projectionShift`) sur le bord RÉELLEMENT dessiné (`frames` : tracé perturbé, sinon enveloppe). `contour` : contour réel de l'ouverture
 * (`signedDepth` > 0 dedans). `pxPerUnit` : pixels finaux par unité locale (1 en pleine précision).
 *   geometry : coordonnées finies ; le bourrelet et le pli restent HORS de l'ouverture ; la plica reste DANS l'ouverture ; les anneaux de la cornée laissent l'iris libre ;
 *   anatomy  : pli inférieur ≤ 0,5 h sous le bord (sillon sous-orbitaire, pas la joue) et entre les canthi ; plica latérale à la caroncule, près du canthus interne ; dôme ≤ 25 % du rayon d'iris ;
 *   style    : un paramètre qui ne se verrait pas à cette taille est un paramètre orphelin (avertissement) ; en fini `flat` (aucun dégradé ajouté) la projection n'agit pas et le dit.
 */
export const PLICA_INSIDE_TOLERANCE = 0.02;   // fraction de la largeur : le croissant peut effleurer le bord perturbé
export const CREASE_MAX_DEPTH = 0.5;          // fraction de h : au-delà, le « pli » serait sur la joue
export const DOME_MAX_REACH = 0.25;           // fraction du rayon d'iris

const finite = (pts: readonly Vec[]): boolean => pts.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y));
const minDist = (p: Vec, poly: readonly Vec[]): number => poly.reduce((m, q) => Math.min(m, Math.hypot(p.x - q.x, p.y - q.y)), Infinity);

export function checkLowerLid(eye: EyeSpec, g: OpeningGeometry, contour: readonly Vec[], frames: { readonly lower: (t: number) => Frame } | undefined, pxPerUnit: number, flat: boolean): Check[] {
  const spec = eye.lids.lower; if (!spec) return [];
  const ll = lowerLidGeometry(g, spec, frames); const out: Check[] = [];
  const all = [...(ll.bulge ?? []), ...ll.creases.flat()];
  out.push(check('geometry', 'lower-lid-finite', '==', Number(finite(all)), 1, 'une coordonnée de la paupière inférieure n’est pas finie'));
  const worstIn = all.reduce((m, p) => Math.max(m, signedDepth(p, contour)), -Infinity);
  out.push(check('geometry', 'lower-lid-outside-opening', '<=', worstIn / Math.max(g.w, 1), 0.002, 'le bourrelet ou le pli inférieur entre dans l’ouverture (ce sont des plis de peau, jamais de la sclère)'));
  out.push(check('geometry', 'lower-crease-segments', '==', ll.creases.length, spec.crease ? spec.crease.segments : 0, 'le nombre de tronçons du pli inférieur n’est pas celui demandé'));
  const deepest = ll.creases.flat().reduce((m, p) => Math.max(m, minDist(p, contour)), 0) / Math.max(g.h, 1);
  out.push(check('anatomy', 'lower-crease-depth', '<=', deepest, CREASE_MAX_DEPTH, 'le pli inférieur descend trop sous le bord libre (sur la joue, plus un sillon sous-orbitaire)', 'warn'));
  const xs = ll.creases.flat().map((p) => p.x); const x0 = g.bbox.x - 0.03 * g.w; const x1 = g.bbox.x + g.bbox.w + 0.03 * g.w;
  out.push(check('anatomy', 'lower-crease-between-canthi', '==', Number(xs.every((x) => x >= x0 && x <= x1)), 1, 'le pli inférieur dépasse les canthi', 'warn'));
  if (ll.bulge) out.push(check('style', 'lower-bulge-visible', '>=', ll.bulgeHeight * pxPerUnit, 0.6, 'le bourrelet de la paupière inférieure fait moins d’un demi-pixel à cette taille (paramètre orphelin)', 'warn'));
  if (spec.crease) {
    const c = spec.crease; const w = g.h * 0.008 * (0.7 + c.visibility) * pxPerUnit * (flat ? 1 : 0.55 * (1 - 0.7 * c.softness) + 0.12);
    out.push(check('style', 'lower-crease-visible', '>=', w, 0.06, 'le pli inférieur est trop fin ou trop transparent pour se voir à cette taille (paramètre orphelin)', 'warn'));
  }
  return out;
}

export function checkPlica(eye: EyeSpec, g: OpeningGeometry, contour: readonly Vec[], frames: { readonly upper: (t: number) => Frame; readonly lower: (t: number) => Frame } | undefined, pxPerUnit: number): Check[] {
  const spec = eye.canthi.inner.plica; if (!spec) return [];
  const car = caruncleOf(g, eye.canthi.inner.caruncle, frames, eye.canthi.inner.position); const tipX = caruncleTipX(g, car, contour, caruncleOf(g, eye.canthi.inner.caruncle, frames, 0), eye.canthi.inner.tilt);
  const pl = plicaOf(g, spec, eye.canthi.inner.caruncle, frames, eye.canthi.inner.position, tipX ?? undefined, contour); if (!pl) return [];
  const out: Check[] = [];
  out.push(check('geometry', 'plica-finite', '==', Number(finite(pl.outline)), 1, 'une coordonnée de la plica n’est pas finie'));
  const worstOut = pl.outline.reduce((m, p) => Math.max(m, -signedDepth(p, contour)), -Infinity);
  out.push(check('geometry', 'plica-inside-opening', '<=', worstOut / Math.max(g.w, 1), PLICA_INSIDE_TOLERANCE, 'la plica sort de l’ouverture (elle vit sur le globe, dans la fente)'));
  const lateral = (pl.center.x - (g.pi.x)) * g.s;   // distance au canthus interne, comptée vers le globe
  out.push(check('anatomy', 'plica-lateral-to-caruncle', '>=', lateral, 0, 'la plica est du côté du nez de la caroncule (elle est latérale)'));
  if (tipX !== null) { const innerMid = pl.outline[pl.outline.length - 5]!; /* milieu de l'arc concave (retour de la base au sommet) */ out.push(check('anatomy', 'plica-abuts-caruncle-tip', '<=', Math.abs((innerMid.x - tipX) * g.s) / Math.max(g.w, 1), 0.02, 'la plica ne touche pas le bout libre de la caroncule (elle est accolée à lui)', 'warn')); }
  out.push(check('anatomy', 'plica-near-inner-canthus', '<=', lateral / Math.max(g.w, 1), 0.2, 'la plica est loin du canthus interne', 'warn'));
  out.push(check('style', 'plica-visible', '>=', pl.thickness * pxPerUnit, 0.5, 'la plica fait moins d’un demi-pixel à cette taille (paramètre orphelin)', 'warn'));
  return out;
}

export function checkCorneaProjection(eye: EyeSpec, irisRx: number, flat: boolean): Check[] {
  const co = eye.cornea; if (!co || co.projection <= 0) return [];
  const out: Check[] = []; const k = limbalReach(co.curvature); const delta = projectionShift(co, irisRx);
  out.push(check('geometry', 'projection-iris-clear', '<=', delta / Math.max(k * irisRx, 1e-9), 0.95 + 1e-9, 'les anneaux de la projection cornéenne mordent sur l’iris'));
  out.push(check('anatomy', 'cornea-dome-reach', '<=', k, DOME_MAX_REACH, 'le dôme cornéen dépasse 25 % du rayon d’iris (au-delà de toute cornée humaine)', 'warn'));
  if (flat) out.push(check('style', 'projection-flat-inert', '==', 0, 1, 'fini plat : la projection cornéenne est un dégradé, elle n’agit pas (aucun dégradé ajouté en aplats) — paramètre orphelin dans ce fini', 'warn'));
  return out;
}
