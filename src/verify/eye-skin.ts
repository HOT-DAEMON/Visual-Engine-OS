import { effectiveGloss, glossArc, glossArcPoint, lidContactBands, lidSurface, LID_SURFACE_MAX_REACH, microLod, skinReliefMarks, tearRidgeCurve, type OpeningGeometry, type Vec } from '../geometry/eye';
import { signedDepth } from '../geometry/eye/lash-clearance';
import type { EyeSpec } from '../schema';
import { check, type Check } from './types';

/**
 * COUCHE « SURFACE & PEAU » (passe 28) de la vérification d'un œil : limbe (EYE-03C), surface antérieure de la cornée (EYE-03E), contact des paupières (EYE-03H) et microrelief cutané (EYE-07D).
 * Calculée avec les MÊMES fonctions que le rendu (`skinReliefMarks`, `glossArc`, `lidContactBands`) sur le contour réellement dessiné (`contour` : `signedDepth` > 0 dedans).
 *   geometry : coordonnées finies ; le microrelief reste HORS de l'ouverture (c'est de la peau) ; l'ombre de contact reste DANS l'ouverture et ne dépasse pas la ligne médiane ; l'arc spéculaire est
 *              au moins à moitié visible (le reste est coupé par la paupière) ;
 *   anatomy  : pores et ridules à moins de 0,6 h au-dessus / 0,3 h sous le bord libre et entre les canthi ; ridules à peu près parallèles à la paupière ; arc spéculaire du côté de la source ;
 *              une cornée sèche (`wear` élevé) n'a pas de reflet net ;
 *   style    : un paramètre invisible à cette taille est un paramètre orphelin (avertissement) ; le voile d'une cornée sèche ne blanchit pas l'iris au-delà de 0,3 ; un limbe net a du contraste.
 */
export const SKIN_MAX_ABOVE = 0.6;          // fraction de h : au-delà, la peau serait celle du front
export const SKIN_MAX_BELOW = 0.3;          // fraction de h : au-delà, ce serait la joue
export const SKIN_LINE_MAX_DEG = 40;        // écart maximal entre une ridule et la corde de la paupière
export const VEIL_MAX_ALPHA = 0.3;          // opacité maximale du voile d'une cornée sèche
export const CONTACT_MAX_DEPTH = 0.5;       // fraction de h : l'ombre de contact ne dépasse pas la ligne médiane
export const ARC_MIN_VISIBLE = 0.5;         // part de l'arc spéculaire qui doit rester dans l'ouverture

const finite = (pts: readonly Vec[]): boolean => pts.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y));
const minDist = (p: Vec, poly: readonly Vec[]): number => poly.reduce((m, q) => Math.min(m, Math.hypot(p.x - q.x, p.y - q.y)), Infinity);

export function checkEyeSkinSurface(eye: EyeSpec, g: OpeningGeometry, contour: readonly Vec[], c: Vec, irisRx: number, irisRy: number, half: Vec, ppu: number): Check[] {
  const out: Check[] = []; const m = eye.microdetail; const h = Math.max(g.hEff, 1);
  const fine = microLod(m?.lod.eyePixels ?? null).fine;

  // EYE-07D — microrelief cutané.
  if (m?.skinRelief && fine > 0) {
    const marks = skinReliefMarks(g, m.skinRelief, eye.seed, fine);
    const pts: Vec[] = [...marks.pores.map((p) => ({ x: p.x, y: p.y })), ...marks.lines.flatMap((l) => [l.a, l.b, l.c])];
    out.push(check('geometry', 'skin-relief-finite', '==', Number(finite(pts)), 1, 'une marque du microrelief cutané n’a pas de coordonnée finie'));
    const inside = pts.filter((p) => signedDepth(p, contour) > 0).length;
    out.push(check('geometry', 'skin-relief-outside-opening', '==', inside, 0, 'du microrelief cutané entre dans l’ouverture (la peau n’est jamais sur la sclère ou l’iris)'));
    const farUp = marks.pores.filter((p) => p.side === 'upper').reduce((mx, p) => Math.max(mx, minDist(p, contour)), 0) / h;
    const farDn = marks.pores.filter((p) => p.side === 'lower').reduce((mx, p) => Math.max(mx, minDist(p, contour)), 0) / h;
    out.push(check('anatomy', 'skin-relief-upper-reach', '<=', farUp, SKIN_MAX_ABOVE, 'des pores sont trop loin au-dessus du bord libre (peau du front)'));
    out.push(check('anatomy', 'skin-relief-lower-reach', '<=', farDn, SKIN_MAX_BELOW, 'des pores sont trop loin sous le bord libre (peau de la joue)'));
    const x0 = g.bbox.x - 0.03 * g.w; const x1 = g.bbox.x + g.bbox.w + 0.03 * g.w;
    out.push(check('anatomy', 'skin-relief-between-canthi', '==', Number(marks.pores.every((p) => p.x >= x0 && p.x <= x1)), 1, 'des pores dépassent les canthi', 'warn'));
    const chord = Math.atan2(g.po.y - g.pi.y, g.po.x - g.pi.x);
    const worst = marks.lines.reduce((mx, l) => { let d = Math.abs(((Math.atan2(l.b.y - l.a.y, l.b.x - l.a.x) - chord) * 180) / Math.PI) % 180; if (d > 90) d = 180 - d; return Math.max(mx, d); }, 0);
    out.push(check('anatomy', 'skin-line-parallel-to-lid', '<=', worst, SKIN_LINE_MAX_DEG, 'une ridule coupe la paupière au lieu de la suivre', 'warn'));
    if (marks.pores.length) out.push(check('style', 'skin-pore-visible', '>=', Math.max(...marks.pores.map((p) => p.r)) * ppu, 0.35, 'les pores font moins d’un tiers de pixel à cette taille (paramètre orphelin)', 'warn'));
  }

  // EYE-03H — contact des paupières.
  if (m?.lidContact && fine > 0) {
    const b = lidContactBands(g.hEff, m.lidContact, fine);
    const reach = Math.max(b.upper ? (b.upper.dy + b.upper.width / 2) / h : 0, b.lower ? (Math.abs(b.lower.dy) + b.lower.width / 2) / h : 0);
    out.push(check('geometry', 'lid-contact-below-midline', '<=', reach, CONTACT_MAX_DEPTH, 'l’ombre de contact d’une paupière dépasse la ligne médiane de l’ouverture'));
    if (b.upper) out.push(check('style', 'lid-contact-upper-visible', '>=', b.upper.alpha, 0.02, 'l’ombre de la paupière haute est trop transparente pour se voir (paramètre orphelin)', 'warn'));
    if (b.lower) out.push(check('style', 'lid-contact-lower-visible', '>=', b.lower.alpha, 0.02, 'l’ombre de la paupière basse est trop transparente pour se voir (paramètre orphelin)', 'warn'));
  }

  // EYE-03E — surface antérieure de la cornée.
  if (m?.surface && fine > 0) {
    const sf = m.surface; const gl = effectiveGloss(sf.gloss, sf.wear);
    if (gl > 0) {
      const arc = glossArc(irisRx, irisRy, half); const n = 9;
      const samples = Array.from({ length: n }, (_, i) => glossArcPoint(arc, c, arc.a0 + ((arc.a1 - arc.a0) * i) / (n - 1)));
      out.push(check('geometry', 'gloss-arc-finite', '==', Number(finite(samples)), 1, 'l’arc spéculaire n’a pas de coordonnée finie'));
      out.push(check('geometry', 'gloss-arc-visible', '>=', samples.filter((p) => signedDepth(p, contour) > 0).length / n, ARC_MIN_VISIBLE, 'plus de la moitié de l’arc spéculaire est cachée par la paupière', 'warn'));
      const lightAng = Math.hypot(half.x, half.y) < 1e-6 ? -Math.PI / 2 : Math.atan2(half.y, half.x);
      out.push(check('anatomy', 'gloss-arc-on-light-side', '==', Math.abs(Math.atan2(Math.sin(arc.mid - lightAng), Math.cos(arc.mid - lightAng))), 0, 'l’arc spéculaire n’est pas du côté de la source', 'error', 1e-6));
      out.push(check('style', 'gloss-arc-visible-px', '>=', irisRy * 0.07 * ppu, 0.5, 'l’arc spéculaire fait moins d’un demi-pixel d’épaisseur à cette taille (paramètre orphelin)', 'warn'));
    }
    out.push(check('anatomy', 'dry-cornea-no-sharp-gloss', '<=', sf.wear >= 0.9 ? gl : 0, 0.2, 'une cornée sèche garde un reflet net (la brillance devrait être éteinte)'));
    out.push(check('style', 'wear-veil-bounded', '<=', sf.wear * 0.2, VEIL_MAX_ALPHA, 'le voile de la cornée sèche blanchit l’iris'));
  }

  // EYE-01B — surface de la paupière supérieure : sur la peau, au-dessus du bord libre, sous l'arcade.
  const up = eye.lids.upper;
  if (up) {
    const ls = lidSurface(g, eye.lids.crease.height);
    out.push(check('geometry', 'lid-surface-above-edge', '==', ls.top.filter((p, i) => i > 0 && i < ls.top.length - 1 && signedDepth(p, contour) > 0).length, 0, 'la surface de la paupière supérieure entre dans l’ouverture'));
    out.push(check('anatomy', 'lid-surface-reach', '<=', ls.reach, LID_SURFACE_MAX_REACH, 'la surface de la paupière supérieure monte jusqu’à l’arcade sourcilière'));
    out.push(check('style', 'lid-surface-visible', '>=', Math.max(up.bulge, up.visibility), 0.05, 'la surface de la paupière supérieure est éteinte (bombement et visibilité quasi nuls : paramètres orphelins)', 'warn'));
  }

  // EYE-02C — relief de la caroncule : il n'existe que s'il y a une caroncule.
  if (eye.canthi.inner.relief > 0) out.push(check('anatomy', 'caruncle-relief-needs-caruncle', '>=', eye.canthi.inner.caruncle, 0.05, 'un relief de caroncule est demandé alors qu’il n’y a pas de caroncule'));

  // EYE-02G — relief du bord lacrymal : dans l'ouverture, tiers interne du bord inférieur.
  if (m?.tearFilm && m.tearFilm.ridge > 0 && fine > 0) {
    const pts = [...tearRidgeCurve(g, -g.hEff * 0.01), ...tearRidgeCurve(g, -g.hEff * 0.03)];
    // Près du canthus l'ouverture est plus mince que le décalage du liseré : la pointe est rognée par le clip (voulu) ; on exige que l'essentiel du liseré reste dedans.
    out.push(check('geometry', 'tear-ridge-inside-opening', '<=', pts.filter((p) => signedDepth(p, contour) <= 0).length / pts.length, 0.2, 'plus d’un cinquième du liseré du bord lacrymal sort de l’ouverture'));
    out.push(check('anatomy', 'tear-ridge-inner-third', '<=', Math.min(...pts.map((p) => p.x)) - g.pi.x < 0 ? 0 : (Math.min(...pts.map((p) => p.x)) - g.pi.x) / g.w, 0.5, 'le liseré du bord lacrymal dépasse le tiers interne du bord inférieur'));
  }

  // EYE-03C — limbe : un limbe net sans contraste est un paramètre orphelin.
  const lim = eye.iris.detail?.limbal;
  if (lim && (lim.sharpness ?? 0) > 0) out.push(check('style', 'limbal-sharpness-visible', '>=', lim.strength * lim.sharpness, 0.05, 'la netteté du limbe ne se voit pas (contraste du limbe trop faible : paramètre orphelin)', 'warn'));
  return out;
}
