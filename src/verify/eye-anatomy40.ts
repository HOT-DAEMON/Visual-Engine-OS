import { caruncleOf, effectiveLowerLid, lidCompression, lowerFoldCount, pointInPolygon, upperFoldCount } from '../geometry/eye';
import { CARUNCLE_MAX_LENGTH_W, caruncleBodyOf, verticalSpan } from '../geometry/eye/caruncle-body';
import type { Frame, OpeningGeometry, Vec } from '../geometry/eye';
import type { EyeSpec } from '../schema';
import { check, type Check } from './types';

/**
 * COUCHE « CARONCULE, PLI INFÉRIEUR, PILE DE PLIS » (passe 40) : géométrie / anatomie / style, mêmes fonctions que le rendu (`caruncleBodyOf`, `effectiveLowerLid`).
 *   geometry : le corps de la caroncule est fini ; son bout libre est DANS l'ouverture (sinon il est invisible) ;
 *   anatomy  : la caroncule est adossée au canthus (longueur ≤ 15 % de la largeur : elle ne gagne pas l'iris), touche les deux bords libres (demi-hauteur ≥ demi-ouverture : ce n'est pas une boule flottante) ;
 *              le pli inférieur (1 tronçon) atteint les deux canthi (≤ 6 % de la largeur) ; pile de plis : ≤ 3 lignes au-dessus (pli palpébral + 1 pli de peau + crête orbitaire), ≤ 2 sous l'œil ;
 *   style    : la teinte de la caroncule est une chair (rouge-rosé) tant que le fini n'est pas stylisé : avertissement seulement.
 */
export const LOWER_CREASE_CANTHUS_W = 0.06;
export const UPPER_LINES_MAX = 3;
export const LOWER_LINES_MAX = 2;

const hueOf = (hex: string): { h: number; s: number } => {
  const n = parseInt(hex.slice(1, 7), 16); const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); const d = mx - mn;
  if (d < 1e-9) return { h: 0, s: 0 };
  const h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: h * 60, s: d / (mx || 1) };
};

type Frames = { readonly upper: (t: number) => Frame; readonly lower: (t: number) => Frame };

/** Lignes de contour empilées au-dessus et sous l'œil (source unique du contrôle et des tests). */
export function foldStack(eye: EyeSpec): { upper: number; lower: number } {
  const c = lidCompression(eye);
  const margin = (eye.periocular?.orbit?.margin ?? 0) > 0.02 ? 1 : 0;
  return { upper: 1 + upperFoldCount(c.upper) + margin, lower: (eye.lids.lower?.crease ? 1 : 0) + lowerFoldCount(eye.lids.lower ? c.lower : 0) };
}

export function checkAnatomy40(eye: EyeSpec, g: OpeningGeometry, poly: readonly Vec[], frames: Frames | undefined): Check[] {
  const out: Check[] = [];
  const car = caruncleOf(g, eye.canthi.inner.caruncle, frames, eye.canthi.inner.position);
  if (car) {
    const b = caruncleBodyOf(g, car, poly, caruncleOf(g, eye.canthi.inner.caruncle, frames, 0), eye.canthi.inner.tilt); const vals = [b.x0, b.cy, b.length, b.ry];
    out.push(check('geometry', 'caruncle-body-finite', '==', Number(vals.every(Number.isFinite)), 1, 'le corps de la caroncule a une coordonnée non finie'));
    out.push(check('geometry', 'caruncle-free-end-inside-opening', '==', Number(pointInPolygon({ x: b.x0 + b.dir * b.length * 0.96, y: b.cy }, poly as Vec[])), 1, 'le bout libre de la caroncule sort de l’ouverture : elle est invisible', 'warn'));
    out.push(check('anatomy', 'caruncle-length-within-canthus', '<=', b.length / g.w, CARUNCLE_MAX_LENGTH_W, 'la caroncule s’étend trop loin du canthus (elle gagne l’iris)'));
    const span = verticalSpan(poly, b.x0 + b.dir * b.length * 0.5); const half = span ? (span.bottom - span.top) / 2 : b.ry;
    out.push(check('anatomy', 'caruncle-touches-lids', '>=', b.ry / Math.max(1e-6, half), 1, 'la caroncule ne touche pas les deux bords libres : boule flottante'));
    const { h, s } = hueOf(eye.canthi.inner.color); const flesh = s < 0.2 || h >= 320 || h <= 45;
    out.push(check('style', 'caruncle-hue-flesh', '==', Number(flesh), 1, 'teinte de caroncule hors du rouge-rosé (œil stylisé ?)', 'warn'));
  }
  const ll = eye.lids.lower?.crease ? effectiveLowerLid(eye, g, frames) : null;
  if (ll && ll.creases.length === 1) {
    const line = ll.creases[0]!; const a = line[0]!, z = line[line.length - 1]!; const d = (p: Vec, q: Vec): number => Math.hypot(p.x - q.x, p.y - q.y);
    const gap = Math.min(Math.max(d(a, g.pi), d(z, g.po)), Math.max(d(a, g.po), d(z, g.pi))) / g.w;
    out.push(check('anatomy', 'lower-crease-reaches-canthi', '<=', gap, LOWER_CREASE_CANTHUS_W, 'le pli inférieur s’arrête avant les canthi : il doit les rejoindre en suivant la courbure du bord libre'));
  }
  const st = foldStack(eye);
  out.push(check('anatomy', 'fold-stack-upper', '<=', st.upper, UPPER_LINES_MAX, 'trop de lignes de pli empilées au-dessus de l’œil (doublé / triplé)'));
  out.push(check('anatomy', 'fold-stack-lower', '<=', st.lower, LOWER_LINES_MAX, 'trop de lignes de pli empilées sous l’œil'));
  return out;
}
