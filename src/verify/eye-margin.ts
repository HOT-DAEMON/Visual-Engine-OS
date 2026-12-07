import { effectiveLowerLid, expectedCrestW, lowerFrame, orbitMargin, upperFrame, MARGIN_SAMPLES, type Frame, type MarginBand, type OpeningGeometry, type Vec } from '../geometry/eye';
import { signedDepth } from '../geometry/eye/lash-clearance';
import { MARGIN_SHADE_DROP_MAX, marginAlphas, marginShadeDrop } from '../render/eye/orbit-margin-render';
import type { EyeSpec } from '../schema';
import { ORBIT_HUMAN_MAX, ORBIT_MIN_ALPHA } from './eye-compression-orbit';
import { check, type Check } from './types';

/**
 * COUCHE « MARGE ORBITAIRE OSSEUSE » (passe 31, `periocular.orbit.margin`) de la vérification d'un œil. Mêmes fonctions que le rendu, sur le bord réellement dessiné.
 *   geometry : coordonnées finies ; les deux bandes HORS de l'ouverture ; arcade au-dessus du pli, rebord infra-orbitaire sous le bourrelet ;
 *   anatomy  : la crête est le bord extérieur (l'ombre reste côté ouverture) ; la crête tombe sur la crête ATTENDUE (`expectedCrestW` : la crête MESURÉE sur les références, repoussée au-delà du pli ou du
 *              bourrelet quand ils montent plus haut) à `MARGIN_CREST_TOL_W` près (toute autre position est un défaut de la géométrie) ; arcade plus épaisse au milieu qu'aux canthi ; plage humaine ;
 *   style    : opacité lisible, bande d'au moins `MARGIN_MIN_PX` d'épaisseur à cette taille, inerte en fini plat : un paramètre sans effet visible est ORPHELIN (avertissement).
 */
export const MARGIN_CREST_TOL_W = 0.03;
export const MARGIN_MIN_PX = 2;
type Frames = { readonly upper: (t: number) => Frame; readonly lower: (t: number) => Frame };
const finite = (pts: readonly Vec[]): boolean => pts.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y));

export function checkMargin(eye: EyeSpec, g: OpeningGeometry, contour: readonly Vec[], frames: Frames | undefined, flat: boolean, ppu: number): Check[] {
  const p = eye.periocular; const m = p?.orbit?.margin ?? 0; if (!p || m <= 0) return [];
  const out: Check[] = []; const W = Math.max(g.w, 1); const bulge = effectiveLowerLid(eye, g, frames)?.bulgeHeight ?? 0; const exp = expectedCrestW(g, { creaseHeight: eye.lids.crease.height, bulge });
  const geo = orbitMargin(g, { creaseHeight: eye.lids.crease.height, bulge, frames });
  const fu = (t: number): Frame => (frames ? frames.upper(t) : upperFrame(g, t)); const fl = (t: number): Frame => (frames ? frames.lower(t) : lowerFrame(g, t));
  const along = (q: Vec, f: Frame): number => (q.x - f.pos.x) * f.N.x + (q.y - f.pos.y) * f.N.y;   // distance au bord libre, le long de la normale sortante
  const edge = (b: MarginBand, fr: (t: number) => Frame, side: 'inner' | 'outer'): number[] => b[side].map((q, i) => along(q, fr(i / MARGIN_SAMPLES)));
  const crest = (b: MarginBand, fr: (t: number) => Frame): number => Math.max(...edge(b, fr, 'outer')) / W;   // crête = point le plus éloigné du bord libre
  const thick = (b: MarginBand, i: number): number => Math.hypot(b.outer[i]!.x - b.inner[i]!.x, b.outer[i]!.y - b.inner[i]!.y);
  const all = [...geo.upper.inner, ...geo.upper.outer, ...geo.lower.inner, ...geo.lower.outer];
  const k = Math.floor(geo.upper.inner.length / 2); const n = geo.upper.inner.length;

  out.push(check('geometry', 'margin-finite', '==', Number(finite(all)), 1, 'un point de la marge orbitaire n’est pas fini'));
  out.push(check('geometry', 'margin-outside-opening', '<=', all.reduce((mx, q) => Math.max(mx, signedDepth(q, contour)), -Infinity) / W, 0.002, 'la marge orbitaire entre dans l’ouverture (c’est de la peau autour de l’œil)'));
  out.push(check('geometry', 'margin-upper-above-crease', '>=', Math.min(...edge(geo.upper, fu, 'inner')), eye.lids.crease.height * g.h, 'l’arcade démarre sous le pli palpébral : l’os ne peut pas être entre le pli et le bord libre'));
  out.push(check('geometry', 'margin-lower-below-bulge', '>=', Math.min(...edge(geo.lower, fl, 'inner')), bulge, 'le rebord infra-orbitaire démarre dans le bourrelet de la paupière inférieure'));
  out.push(check('anatomy', 'margin-crest-outside-shade', '>=', Math.min(thick(geo.upper, k), thick(geo.lower, k)), 1e-6, 'la crête n’est pas au-delà de l’ombre : l’ombre doit rester côté ouverture'));
  out.push(check('anatomy', 'margin-upper-crest-measured', '<=', Math.abs(crest(geo.upper, fu) - exp.upper), MARGIN_CREST_TOL_W, 'la crête de l’arcade ne tombe ni sur la crête mesurée ni juste au-delà du pli : géométrie de la marge incohérente'));
  out.push(check('anatomy', 'margin-lower-crest-measured', '<=', Math.abs(crest(geo.lower, fl) - exp.lower), MARGIN_CREST_TOL_W, 'la crête du rebord infra-orbitaire ne tombe ni sur la crête mesurée ni juste sous le bourrelet : géométrie de la marge incohérente'));
  out.push(check('anatomy', 'margin-arcade-thicker-mid-than-ends', '>=', thick(geo.upper, k), Math.max(thick(geo.upper, 0), thick(geo.upper, n - 1)), 'l’arcade n’est pas plus épaisse au milieu qu’aux canthi'));
  out.push(check('anatomy', 'margin-shade-within-measure', '<=', marginShadeDrop(p), MARGIN_SHADE_DROP_MAX, 'l’ombre du rebord infra-orbitaire retire plus de lumière que le creux MESURÉ sur les références (LOWER_BAND_DEPTH) : elle se lit comme des cernes', 'warn'));
  out.push(check('anatomy', 'margin-human-range', '<=', m, ORBIT_HUMAN_MAX, 'marge osseuse hors de la plage humaine (relief de caricature)', 'warn'));
  const a = marginAlphas(p);
  out.push(check('style', 'margin-visible', '>=', Math.max(a.shade, a.light), ORBIT_MIN_ALPHA, 'la marge osseuse est trop transparente pour se lire (poids × volume × visibilité trop bas : paramètre orphelin)', 'warn'));
  out.push(check('style', 'margin-readable-size', '>=', Math.min(thick(geo.upper, k), thick(geo.lower, k)) * ppu, MARGIN_MIN_PX, 'la marge osseuse fait moins de 2 px d’épaisseur à cette taille (paramètre orphelin)', 'warn'));
  if (p.volume > 0.005) out.push(check('style', 'margin-flat-inert', '==', Number(!flat), 1, 'fini plat : la marge est faite de dégradés, elle n’agit pas (paramètre orphelin dans ce fini)', 'warn'));
  return out;
}
