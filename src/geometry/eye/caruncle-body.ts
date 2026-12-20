import type { Caruncle } from './canthi-fold';
import type { OpeningGeometry } from './opening';
import type { Vec } from './primitives';

/**
 * CORPS DE LA CARONCULE (passe 40) — la caroncule lacrymale n'est PAS une boule posée dans le coin : c'est un petit monticule charnu logé dans le lac lacrymal, ADOSSÉ au canthus interne.
 * Côté nez il épouse l'angle où les deux bords libres se rejoignent (il n'a donc pas de bord propre), en haut et en bas il touche les deux bords libres, et seul son bout latéral
 * (côté globe) est arrondi et libre. Forme retenue : une DEMI-ELLIPSE centrée sur le canthus (`g.pi`), qui s'étend côté globe, de demi-hauteur `ry` assez grande pour atteindre les
 * deux bords ; le clip de l'ouverture (déjà appliqué au groupe `inner`) en fait un coin rempli à bout arrondi. `caruncleOf` (taille, ancrage, couleur) reste la source de la taille :
 * le bout latéral du corps tombe exactement où tombait celui de l'ancienne ellipse (`cx + s·rx`), donc la plica, accolée à lui, ne bouge pas.
 */
export interface CaruncleBody {
  /** x du canthus interne = centre de la demi-ellipse. */
  readonly x0: number;
  /** Ordonnée du centre : milieu des bords libres à mi-longueur du corps. */
  readonly cy: number;
  /** Longueur du corps du canthus au bout latéral (demi-axe horizontal de l'ellipse). */
  readonly length: number;
  /** Demi-hauteur de l'ellipse (≥ demi-ouverture locale : les deux bords libres coupent le corps). */
  readonly ry: number;
  /** Sens du globe depuis le canthus (+1 / −1), `g.s`. */
  readonly dir: 1 | -1;
  /** Passe 47 : inclinaison (degrés, > 0 : le bout libre descend) autour du centre `(x0, cy)` — `canthi.inner.tilt`. Le rendu tourne le groupe de la caroncule d'autant (signée par `dir`). */
  readonly tiltDeg: number;
}

/** Étendue verticale [haut, bas] du polygone à l'abscisse `x` (plus petit / plus grand y des intersections) ; `null` si le polygone n'y passe pas. */
export function verticalSpan(poly: readonly Vec[], x: number): { top: number; bottom: number } | null {
  let top = Infinity; let bottom = -Infinity;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]!; const b = poly[(i + 1) % poly.length]!;
    if ((a.x - x) * (b.x - x) > 0 || a.x === b.x) continue;
    const y = a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x);
    if (y < top) top = y; if (y > bottom) bottom = y;
  }
  return top === Infinity ? null : { top, bottom };
}

/** Facteur de la demi-hauteur sur la demi-ouverture locale : > 1 pour que les bords libres coupent le corps (il touche haut ET bas), pas pour qu'il flotte. */
export const CARUNCLE_RY_OVER_OPEN = 1.12;
/** Longueur maximale du corps (fraction de la largeur de l'ouverture) : au-delà il gagnerait l'iris ; borne partagée avec la vérification. */
export const CARUNCLE_MAX_LENGTH_W = 0.15;

/** `poly` : contour RÉELLEMENT dessiné de l'ouverture (bords irréguliers compris), même que celui du clip. */
/** Glissement maximal du centre (× longueur) : vers le globe (`inner.position` > 0) et vers le nez (< 0) ; au-delà le coin ne serait plus rempli. */
export const CARUNCLE_SLIDE_MAX = 0.5; export const CARUNCLE_SLIDE_NOSE_MAX = 0.3;

/** `mid` : la caroncule à la position par défaut (0). `inner.position` fait glisser le centre de la demi-ellipse le long de l'axe de la distance dont l'ancrage a glissé depuis `mid` (vers le globe ≤ 0,5 × longueur, vers le nez ≤ 0,3). Sans `mid` : collée au canthus. À la position 0 le rendu est celui d'avant le glissement. */
export function caruncleBodyOf(g: OpeningGeometry, car: Caruncle, poly: readonly Vec[], mid?: Caruncle | null, tiltDeg = 0): CaruncleBody {
  // Longueur = largeur MESURÉE de la caroncule (2·rx, passe 33 : 0,365 R sur 10b), comptée depuis le canthus : le coin cache la moitié nasale de l'ellipse, donc la largeur visible est `length`.
  // L'ancrage historique (cx) est trop variable pour la porter : |cx − canthus| vaut de 0,26 à 4,1 rx selon l'enveloppe.
  const length = Math.min(2 * car.rx, CARUNCLE_MAX_LENGTH_W * 0.95 * g.w);
  const slide = mid ? Math.min(CARUNCLE_SLIDE_MAX * length, Math.max(-CARUNCLE_SLIDE_NOSE_MAX * length, (car.cx - mid.cx) * g.s)) : 0;
  const span = verticalSpan(poly, g.pi.x + g.s * (slide + length * 0.5));
  const cy = span ? (span.top + span.bottom) / 2 : car.cy;
  const ry = Math.max(car.ry, span ? ((span.bottom - span.top) / 2) * CARUNCLE_RY_OVER_OPEN : 0);
  return { x0: g.pi.x + g.s * slide, cy, length, ry, dir: g.s, tiltDeg };
}

/** Contour du bout LATÉRAL (arc libre) : `n + 1` points de −`halfDeg` à +`halfDeg` autour de l'axe horizontal ; sert à la ligne de séparation avec la plica et à la vérification. */
export function caruncleFreeEdge(b: CaruncleBody, halfDeg = 72, n = 12): Vec[] {
  const out: Vec[] = [];
  for (let i = 0; i <= n; i++) { const a = ((-halfDeg + (2 * halfDeg * i) / n) * Math.PI) / 180; out.push({ x: b.x0 + b.dir * b.length * Math.cos(a), y: b.cy + b.ry * Math.sin(a) }); }
  return out;
}

/** x du bout LIBRE du corps (côté globe) : où la plica vient s'accoler (passe 41) ; source unique du rendu et de la vérification. `null` : pas de caroncule. */
/** Position du bout libre APRÈS inclinaison : le corps tourne autour de son centre, le bout se rapproche du canthus de `cos(tilt)` et descend de `sin(tilt)`. */
export function caruncleTip(b: CaruncleBody): Vec {
  const a = (b.tiltDeg * b.dir * Math.PI) / 180;
  return { x: b.x0 + b.dir * b.length * Math.cos(a), y: b.cy + b.dir * b.length * Math.sin(a) * b.dir * b.dir };
}
export function caruncleTipX(g: OpeningGeometry, car: Caruncle | null, poly: readonly Vec[], mid?: Caruncle | null, tiltDeg = 0): number | null {
  if (!car) return null; return caruncleTip(caruncleBodyOf(g, car, poly, mid, tiltDeg)).x;
}
