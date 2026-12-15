import { bulgeScale, cheekJoinOf, creaseCurve, creaseIsWhole, creaseSpanGeometry, foldGeometry, innerLakeOf, lidSurface, lidTension, effectiveLowerLid, outerCornerOf, reachScale, ringOf, upperEdgeShift, upperFrame, type EdgeIrregularity, type Frame, type OpeningGeometry, type Vec } from '../geometry/eye';
import { epicanthusBow, innerAnchorT } from '../geometry/eye/canthi-fold';
import { signedDepth } from '../geometry/eye/lash-clearance';
import { LOWER_BULGE_MAX } from '../geometry/eye/lower-lid';
import { CHEEK_LAYER_ALPHA } from '../render/eye/periocular-render';
import { RING_LAYERS } from '../geometry/eye';
import { edgeSpecOf, lowerEdgeWidth, upperEdgeWidth, upperHaloLayers } from '../render/eye/lid-edge-render';
import type { EyeSpec } from '../schema';
import { check, type Check } from './types';

/**
 * COUCHE « PAUPIÈRES, PLI, PÉRIOCULAIRE, CANTHI » (passe 29) de la vérification d'un œil : tension des paupières, bords libres, longueur / continuité du pli, enveloppe périoculaire et raccord à la joue, canthi
 * (position, profondeur, visibilité, tension) et courbure de l'épicanthus. Calculée avec les MÊMES fonctions que le rendu, sur le bord réellement dessiné (`contour`, `frames`, `edges`).
 *   geometry : coordonnées finies ; surfaces de peau HORS de l'ouverture ; ombres de canthus DANS l'ouverture ; anneau orbitaire qui enveloppe l'ouverture ; tronçons de pli dans [t0, 1] ;
 *   anatomy  : tension dans une plage humaine ; pli jamais sous le pli épicanthique, ancré au canthus externe ; bord inférieur pas plus épais que le supérieur ; ancrage proche du canthus interne ; joue côté externe ;
 *   style    : un paramètre qui ne se verrait pas à cette taille (ou dans ce fini) est un paramètre ORPHELIN (avertissement, jamais une erreur).
 */
export const TENSION_HUMAN_MAX = 0.85;      // au-delà : peau de caricature (aplat ou poche extrême)
export const MIN_VISIBLE_PX = 0.5;          // variation minimale d'un contrôle à la taille de rendu
export const CREASE_MIN_DRAWN_PX = 3;       // longueur minimale du pli tracé
export const ANCHOR_MAX_FROM_CORNER = 0.2;  // fraction de la largeur
export const RING_MAX_RADIUS = 0.95;        // l'ouverture doit tenir dans l'ellipse de l'anneau

const finite = (pts: readonly Vec[]): boolean => pts.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y));
type Frames = { readonly upper: (t: number) => Frame; readonly lower: (t: number) => Frame };

export function checkLidTension(eye: EyeSpec, g: OpeningGeometry, contour: readonly Vec[], frames: Frames | undefined, ppu: number): Check[] {
  if (!eye.lids.tension) return [];
  const t = lidTension(eye); const out: Check[] = [];
  const surf = eye.lids.upper ? lidSurface(g, eye.lids.crease.height, 28, t.upper) : null;
  const ll = effectiveLowerLid(eye, g, frames);
  const pts = [...(surf ? [...surf.edge, ...surf.top] : []), ...(ll?.bulge ?? []), ...(ll?.creases.flat() ?? [])];
  out.push(check('geometry', 'tension-finite', '==', Number(finite(pts) && Number.isFinite(t.upper) && Number.isFinite(t.lower)), 1, 'une coordonnée de la peau tendue ou relâchée n’est pas finie'));
  const worstIn = [...(surf?.top ?? []), ...(ll?.bulge ?? []), ...(ll?.creases.flat() ?? [])].reduce((m, p) => Math.max(m, signedDepth(p, contour)), -Infinity);
  if (pts.length > 0) out.push(check('geometry', 'tension-outside-opening', '<=', worstIn / Math.max(g.w, 1), 0.002, 'la peau tendue ou relâchée entre dans l’ouverture (bourrelet, bande ou pli sur la sclère)'));
  out.push(check('anatomy', 'tension-human-range', '<=', Math.max(Math.abs(t.upper), Math.abs(t.lower)), TENSION_HUMAN_MAX, 'tension hors de la plage humaine (peau plate comme une plaque ou poche extrême) : caricature', 'warn'));
  if (t.upper !== 0) {
    out.push(check('style', 'tension-upper-has-target', '==', Number(eye.lids.crease.height > 0.005 || !!eye.lids.upper), 1, 'la tension supérieure n’a ni pli ni surface de paupière à tendre (paramètre orphelin)', 'warn'));
    if (surf) out.push(check('style', 'tension-upper-visible', '>=', Math.abs(reachScale(t.upper) - 1) * g.hEff * (0.14 + 0.5 * eye.lids.crease.height) * ppu, MIN_VISIBLE_PX, 'la tension supérieure change la bande de peau de moins d’un demi-pixel à cette taille (paramètre orphelin)', 'warn'));
  }
  if (t.lower !== 0) {
    out.push(check('style', 'tension-lower-has-lid', '==', Number(!!eye.lids.lower), 1, 'la tension inférieure n’a pas de paupière inférieure à tendre (`lids.lower` absent : paramètre orphelin)', 'warn'));
    if (eye.lids.lower) out.push(check('style', 'tension-lower-visible', '>=', Math.abs(bulgeScale(t.lower) - 1) * eye.lids.lower.bulge * LOWER_BULGE_MAX * g.h * ppu, MIN_VISIBLE_PX, 'la tension inférieure change le bourrelet de moins d’un demi-pixel à cette taille (paramètre orphelin)', 'warn'));
  }
  return out;
}

export function checkCreaseAndEdges(eye: EyeSpec, g: OpeningGeometry, edges: EdgeIrregularity | null, ppu: number, flat: boolean): Check[] {
  const out: Check[] = []; const c = eye.lids.crease;
  if (!creaseIsWhole(c) && c.height > 0.005) {
    const cubic = creaseCurve(g, c.height, edges ? (t) => upperEdgeShift(g, edges, t) : undefined)!;
    const fold = foldGeometry(g, eye.epicanthicFold); const cs = creaseSpanGeometry(g, cubic, c, fold?.cover ?? 0);
    out.push(check('geometry', 'crease-pieces-finite', '==', Number(cs.pieces.every((p) => finite([p.curve.p0, p.curve.p1, p.curve.p2, p.curve.p3]))), 1, 'une coordonnée d’un tronçon de pli n’est pas finie'));
    out.push(check('geometry', 'crease-pieces-in-span', '==', Number(cs.pieces.every((p) => p.t0 >= cs.t0 - 1e-9 && p.t1 <= 1 + 1e-9 && p.t1 > p.t0)), 1, 'un tronçon du pli sort de la part gardée par `span`'));
    out.push(check('anatomy', 'crease-anchored-outer', '>=', cs.pieces[cs.pieces.length - 1]!.t1, 1 - 1e-9, 'le pli partiel ne rejoint pas le canthus externe (il se raccourcit par l’intérieur)'));
    if (fold) out.push(check('anatomy', 'crease-clear-of-fold', '>=', (cs.pieces[0]!.curve.p0.x - g.pi.x) * g.s - fold.cover * 0.97, 0, 'le pli démarre sous le pli épicanthique (le recouvrement le cache : il naît à côté, pas dessous)'));
    out.push(check('style', 'crease-drawn-visible', '>=', cs.drawn * g.w * ppu, CREASE_MIN_DRAWN_PX, 'la part tracée du pli fait moins de 3 px à cette taille (paramètre orphelin)', 'warn'));
  }
  if (eye.lids.edge) {
    const e = edgeSpecOf(eye); const th = eye.lids.thickness * eye.shape.height;
    if (e.upperSharpness < 0.999) {
      out.push(check('style', 'upper-edge-flat-inert', '==', Number(!flat), 1, 'fini plat : le bord supérieur est un trait plein, la netteté n’agit pas (paramètre orphelin dans ce fini)', 'warn'));
      const halo = (upperHaloLayers(e.upperSharpness)[0]![0] - 1) * th * ppu;
      out.push(check('style', 'upper-edge-halo-visible', '>=', halo, MIN_VISIBLE_PX, 'le halo du bord estompé fait moins d’un demi-pixel de plus que le trait (paramètre orphelin)', 'warn'));
    }
    if (e.lowerProfile > 0.005) {
      const widest = Math.max(...Array.from({ length: 21 }, (_, i) => lowerEdgeWidth(th, e.lowerProfile, i / 20)));
      out.push(check('anatomy', 'lower-edge-not-thicker-than-upper', '<=', widest, th, 'le bord libre inférieur est plus épais que le supérieur (le tarse inférieur est plus fin)', 'warn'));
      out.push(check('style', 'lower-profile-visible', '>=', (widest - th * 0.35) * ppu, MIN_VISIBLE_PX, 'le profil du bord inférieur ajoute moins d’un demi-pixel (paramètre orphelin)', 'warn'));
    }
    if (e.upperTaper > 0.005) {
      const ws = Array.from({ length: 21 }, (_, i) => upperEdgeWidth(th, e.upperTaper, i / 20));
      out.push(check('geometry', 'upper-edge-finite', '==', Number(ws.every((w) => Number.isFinite(w) && w > 0)), 1, 'une épaisseur du bord supérieur n’est pas finie ou est nulle'));
      out.push(check('geometry', 'upper-edge-converges', '==', Number(ws[0]! < ws[10]! && ws[20]! < ws[10]! && ws.slice(0, 10).every((w, i) => ws[i + 1]! >= w - 1e-9) && ws.slice(10, 20).every((w, i) => ws[i + 11]! <= w + 1e-9)), 1, 'le bord supérieur ne s’épaissit pas de façon continue du canthus vers le centre puis ne s’affine pas de l’autre côté (il ne converge pas aux deux canthi)'));
      out.push(check('anatomy', 'upper-edge-not-thinner-than-lower-at-canthus', '>=', Math.min(ws[0]!, ws[20]!), lowerEdgeWidth(th, e.lowerProfile, 0), 'au canthus, le bord libre supérieur est plus fin que l’inférieur (la paupière haute garde le tarse le plus épais)', 'warn'));
      out.push(check('style', 'upper-taper-visible', '>=', (th - Math.min(ws[0]!, ws[20]!)) * ppu, MIN_VISIBLE_PX, 'la convergence du bord supérieur retire moins d’un demi-pixel d’épaisseur au canthus (paramètre orphelin)', 'warn'));
    }
    if (flat && Math.abs(e.lowerContrast - 0.55) > 0.005) out.push(check('style', 'lower-contrast-flat-inert', '==', 0, 1, 'fini plat : le bord inférieur est plein (aucune translucidité), le contraste n’agit pas (paramètre orphelin dans ce fini)', 'warn'));
  }
  return out;
}

export function checkPeriocular(eye: EyeSpec, g: OpeningGeometry, contour: readonly Vec[], frames: Frames | undefined, ppu: number, flat: boolean): Check[] {
  const p = eye.periocular; if (!p) return [];
  const out: Check[] = []; const r = ringOf(g, p);
  const norm = (q: Vec): number => Math.hypot((q.x - r.cx) / r.rx, (q.y - r.cy) / r.ry);
  out.push(check('geometry', 'periocular-finite', '==', Number([r.cx, r.cy, r.rx, r.ry].every(Number.isFinite)), 1, 'une valeur de l’anneau orbitaire n’est pas finie'));
  out.push(check('geometry', 'periocular-ring-envelops-opening', '<=', contour.reduce((m, q) => Math.max(m, norm(q)), 0), RING_MAX_RADIUS, 'l’ouverture sort de l’anneau orbitaire (le creux passerait au travers de l’œil)'));
  if (p.volume > 0.005) {
    out.push(check('style', 'periocular-flat-inert', '==', Number(!flat), 1, 'fini plat : l’anneau orbitaire est un dégradé, il n’agit pas (aucun dégradé ajouté en aplats : paramètre orphelin dans ce fini)', 'warn'));
    out.push(check('style', 'periocular-volume-visible', '>=', 0.3 * p.volume * p.visibility, 0.03, 'le creux orbitaire est trop transparent pour se lire (volume × visibilité trop bas : paramètre orphelin)', 'warn'));
  } else if (!p.cheekJoin) out.push(check('style', 'periocular-transition-has-target', '==', 0, 1, 'ni volume ni raccord à la joue : la transition et la visibilité n’ont rien à étaler (paramètres orphelins)', 'warn'));
  const bulge = effectiveLowerLid(eye, g, frames)?.bulgeHeight ?? 0;
  const cj = cheekJoinOf(g, p, bulge, frames);
  if (cj) {
    const all = [...cj.inner, ...cj.layers.flat()];
    out.push(check('geometry', 'cheek-join-finite', '==', Number(finite(all)), 1, 'une coordonnée du raccord à la joue n’est pas finie'));
    out.push(check('geometry', 'cheek-join-outside-opening', '<=', all.reduce((m, q) => Math.max(m, signedDepth(q, contour)), -Infinity) / Math.max(g.w, 1), 0.002, 'le raccord à la joue entre dans l’ouverture (c’est de la peau sous la paupière inférieure)'));
    const x0 = g.bbox.x - 0.03 * g.w; const x1 = g.bbox.x + g.bbox.w + 0.03 * g.w;
    out.push(check('anatomy', 'cheek-join-between-canthi', '==', Number(all.every((q) => q.x >= x0 && q.x <= x1)), 1, 'le raccord à la joue dépasse les canthi', 'warn'));
    if (cj.lift) out.push(check('anatomy', 'cheek-lift-outer-side', '>=', (cj.lift.cx - (g.bbox.x + g.bbox.w / 2)) * g.s, 0, 'le bombement de joue est côté nez : il se loge sous la partie externe de la paupière inférieure', 'warn'));
    if (!flat && p.cheekJoin!.shadow > 0.005) out.push(check('style', 'cheek-shadow-visible', '>=', RING_LAYERS * CHEEK_LAYER_ALPHA * p.cheekJoin!.shadow * p.visibility, 0.03, 'l’ombre du raccord à la joue est trop transparente pour se lire (paramètre orphelin)', 'warn'));
    if (flat && p.cheekJoin!.lift > 0.005) out.push(check('style', 'cheek-lift-flat-inert', '==', 0, 1, 'fini plat : le bombement de joue est un dégradé, il n’agit pas (paramètre orphelin dans ce fini)', 'warn'));
    if (cj.reach * ppu < 1) out.push(check('style', 'cheek-join-reach-visible', '>=', cj.reach * ppu, 1, 'le raccord à la joue fait moins d’un pixel de large à cette taille (paramètre orphelin)', 'warn'));
  }
  return out;
}

export function checkCanthiAndFold(eye: EyeSpec, g: OpeningGeometry, contour: readonly Vec[], frames: Frames | undefined, ppu: number, flat: boolean): Check[] {
  const out: Check[] = []; const inner = eye.canthi.inner; const outer = eye.canthi.outer;
  const lake = innerLakeOf(g, inner.depth, frames, inner.position);
  const corner = outerCornerOf(g, outer.visibility, frames);
  if (inner.position !== 0 || lake) {
    const ta = innerAnchorT(inner.position); const a = (frames ? frames.upper(ta) : upperFrame(g, ta)).pos;
    out.push(check('anatomy', 'inner-anchor-near-corner', '<=', Math.hypot(a.x - g.pi.x, a.y - g.pi.y) / Math.max(g.w, 1), ANCHOR_MAX_FROM_CORNER, 'l’ancrage de la caroncule est loin du canthus interne', 'warn'));
  }
  if (lake) {
    out.push(check('geometry', 'inner-lake-inside-opening', '>=', signedDepth({ x: lake.cx, y: lake.cy }, contour), 0, 'le centre du lac lacrymal est hors de l’ouverture'));
    out.push(check('style', 'inner-lake-flat-inert', '==', Number(!flat), 1, 'fini plat : l’ombre du lac lacrymal est un dégradé, elle n’agit pas (paramètre orphelin dans ce fini)', 'warn'));
    out.push(check('style', 'inner-lake-visible', '>=', Math.min(lake.rx, lake.ry) * ppu, 1, 'le lac lacrymal fait moins d’un pixel à cette taille (paramètre orphelin)', 'warn'));
  }
  if (corner) {
    out.push(check('geometry', 'outer-corner-inside-opening', '>=', signedDepth({ x: corner.cx, y: corner.cy }, contour), 0, 'le centre de la commissure externe est hors de l’ouverture'));
    out.push(check('style', 'outer-corner-flat-inert', '==', Number(!flat), 1, 'fini plat : l’ombre de la commissure est un dégradé, elle n’agit pas (paramètre orphelin dans ce fini)', 'warn'));
    out.push(check('style', 'outer-corner-visible', '>=', Math.min(corner.rx, corner.ry) * ppu, 1, 'la commissure externe fait moins d’un pixel à cette taille (paramètre orphelin)', 'warn'));
  }
  if (outer.tension > 0) {
    out.push(check('anatomy', 'outer-tension-human-range', '<=', outer.tension, TENSION_HUMAN_MAX, 'tension du canthus externe hors de la plage humaine (coin en pointe d’aiguille)', 'warn'));
    out.push(check('style', 'outer-tension-visible', '>=', g.w * 0.16 * 0.6 * outer.tension * outer.roundness * ppu, MIN_VISIBLE_PX, 'la tension du canthus externe déplace le coin de moins d’un demi-pixel (paramètre orphelin : arrondi déjà presque nul ou œil trop petit)', 'warn'));
  }
  const f = eye.epicanthicFold;
  if (Math.abs(f.curvature - 0.5) > 0.005) {
    const fg = foldGeometry(g, f);
    out.push(check('style', 'epicanthus-curvature-has-fold', '==', Number(!!fg), 1, 'la courbure de l’épicanthus n’agit pas sans pli (`epicanthicFold.amount` = 0 : paramètre orphelin)', 'warn'));
    if (fg) out.push(check('style', 'epicanthus-curvature-visible', '>=', Math.abs(epicanthusBow(f.curvature) - 1) * fg.cover * 1.5 * ppu, MIN_VISIBLE_PX, 'la courbure de l’épicanthus déplace l’arête de moins d’un demi-pixel (paramètre orphelin)', 'warn'));
  }
  return out;
}
