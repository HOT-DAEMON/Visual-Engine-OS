import { rad } from '../../core/math';
import { cubicAt, pointInPolygon, type Vec } from './primitives';
import type { EyeSpec } from '../../schema';
import { openingGeometry, type OpeningGeometry } from './opening';
import { openingPolygon } from './opening-polygon';

/**
 * Rotation 3D RÉELLE de l'enveloppe palpébrale (modèle `sphere`) : chaque point de l'ouverture est repris sur la sphère de la tête,
 * tourné (lacet puis tangage), et reprojeté en orthographique. Contrairement à l'écrasement uniforme du modèle `flat`, le canthus proche et
 * le canthus lointain ne se raccourcissent pas pareil, et le raccourcissement dépend de la POSITION de l'œil sur la tête (`azimuthDeg`).
 *
 * Construction (exacte, sans approximation de petits angles) :
 *  1. l'œil dessiné de face est une vue ÉCRAN ; le centre de l'œil est sur la sphère à l'azimut `a`, à (R sin a, 0, R cos a) ;
 *  2. un point d'écran (X, Y) relatif au centre correspond au point de sphère (R sin a + X, Y, √(R² − x² − y²)) — inverse de l'orthographique ;
 *  3. on tourne ce point (lacet φ autour de Y, tangage θ autour de X, mêmes conventions que lighting/head-turn.ts) et on reprojette ;
 *  4. sortie = position reprojetée − position d'écran du centre non tourné → identité EXACTE à φ = θ = 0 (testé).
 * Invariant analytique testé : au centre, la compression horizontale vaut cos(a + φ) / cos(a) (même loi que docs/FACE-POSE.md).
 */
export interface TurnParams {
  readonly yawDeg: number;
  readonly pitchDeg: number;
  /** Position de l'œil sur la tête, autour de l'axe vertical : 0 = face ; ± ≈ 22° pour deux yeux d'un visage humain. */
  readonly azimuthDeg: number;
  /** Rayon de la tête, mêmes unités que l'œil (≈ 3 × largeur de l'œil pour une tête humaine : œil 30 mm, tête 90 mm). */
  readonly radius: number;
}

export interface Jacobian { readonly a: number; readonly b: number; readonly c: number; readonly d: number; }

export interface TurnedOpening {
  readonly g: OpeningGeometry;
  /** Matrice linéaire locale au centre de l'œil (x' = a x + b y, y' = c x + d y). */
  readonly jac: Jacobian;
  /** Décalage de parallaxe du centre de l'œil. */
  readonly shift: Vec;
  /** Composante z (0…1, en fraction du rayon) de la normale de surface au centre après rotation : ≤ 0 = œil derrière le crâne. */
  readonly facing: number;
  /**
   * Passe 24 : image EXACTE (projection sur la sphère, même `recenter` que l'ouverture) du centre de la boîte de l'œil de face décalé de `offset`
   * (le regard). Remplace « centre de la boîte tournée + matrice locale × décalage », faux dès que la sphère courbe l'ouverture : à lacet 60° la boîte
   * tournée est excentrée de ≈ 11 unités sur un œil de 34, et le centre d'iris sortait de l'ouverture (mesuré, `EYES-PASS-24.md` § 1).
   */
  readonly centerAt: (offset: Vec, iris?: { readonly rx: number; readonly ry: number }) => Vec;
}

/** Applique la rotation à un point d'écran (relatif au centre de l'œil). */
export function turnPoint(p: Vec, t: TurnParams): Vec {
  const R = t.radius;
  const a = rad(t.azimuthDeg);
  const x = R * Math.sin(a) + p.x;
  const y = p.y;
  const zz = R * R - x * x - y * y;
  const z = Math.sqrt(Math.max(zz, (0.02 * R) ** 2));
  const ph = rad(t.yawDeg);
  const th = rad(t.pitchDeg);
  const x1 = x * Math.cos(ph) + z * Math.sin(ph);
  const z1 = -x * Math.sin(ph) + z * Math.cos(ph);
  const y2 = y * Math.cos(th) - z1 * Math.sin(th);
  return { x: x1 - R * Math.sin(a), y: y2 };
}

export function jacobianAtCenter(t: TurnParams): Jacobian {
  const e = t.radius * 1e-4;
  const px = turnPoint({ x: e, y: 0 }, t);
  const mx = turnPoint({ x: -e, y: 0 }, t);
  const py = turnPoint({ x: 0, y: e }, t);
  const my = turnPoint({ x: 0, y: -e }, t);
  return { a: (px.x - mx.x) / (2 * e), b: (py.x - my.x) / (2 * e), c: (px.y - mx.y) / (2 * e), d: (py.y - my.y) / (2 * e) };
}

/** Normale de surface au centre après rotation : z du point central tourné / R. */
export function facingOf(t: TurnParams): number {
  const a = rad(t.azimuthDeg);
  const ph = rad(t.yawDeg);
  const th = rad(t.pitchDeg);
  const z0 = Math.cos(a);
  const x0 = Math.sin(a);
  const z1 = -x0 * Math.sin(ph) + z0 * Math.cos(ph);
  return z1 * Math.cos(th);
}

/** Ouverture tournée : les six points de contrôle passent par `turnPoint` ; boîte, largeur et hauteurs sont recalculées. */
export function turnOpening(g: OpeningGeometry, t: TurnParams, recenter = true): TurnedOpening {
  // `recenter` : retire la parallaxe du centre (l'œil tourne « sur place »). La parallaxe reste fournie dans `shift` pour un hôte (visage) qui place l'œil lui-même.
  const sh = turnPoint({ x: 0, y: 0 }, t);
  const m = (p: Vec): Vec => {
    const q = turnPoint(p, t);
    return recenter ? { x: q.x - sh.x, y: q.y - sh.y } : q;
  };
  const pi = m(g.pi); const po = m(g.po); const u1 = m(g.u1); const u2 = m(g.u2); const l1 = m(g.l1); const l2 = m(g.l2);
  let minX = Infinity; let minY = Infinity; let maxX = -Infinity; let maxY = -Infinity;
  const N = 32;
  for (let i = 0; i <= N; i++)
    for (const p of [cubicAt(pi, u1, u2, po, i / N), cubicAt(po, l1, l2, pi, i / N)]) {
      minX = Math.min(minX, p.x); minY = Math.min(minY, p.y); maxX = Math.max(maxX, p.x); maxY = Math.max(maxY, p.y);
    }
  const jac = jacobianAtCenter(t);
  const sy = Math.hypot(jac.b, jac.d);
  const sx = Math.hypot(jac.a, jac.c);
  const out: OpeningGeometry = { ...g, pi, po, u1, u2, l1, l2, w: g.w * sx, h: g.h * sy, hEff: g.hEff * sy, bbox: { x: minX, y: minY, w: maxX - minX, h: maxY - minY } };
  const cx = g.bbox.x + g.bbox.w / 2; const cy = g.bbox.y + g.bbox.h / 2;
  return { g: out, jac, shift: sh, facing: facingOf(t), centerAt: (o, iris) => keepInsideOpening(m({ x: cx + o.x, y: cy + o.y }), out, iris ? { rx: iris.rx, ry: iris.ry, jac } : null) };
}

/** Marge de rappel (fraction de la distance au centroïde) : le point rappelé n'est pas posé EXACTEMENT sur la limite. */
export const KEEP_INSIDE_MARGIN = 0.06;
/** Part minimale de l'iris (centre + anneau de 24 points, comme dessiné) que le rendu garde dans l'ouverture ; supérieure au seuil 0,2 de `iris-meets-opening` pour que l'écart reste net. */
export const IRIS_FIT_MIN_SHARE = 0.3;

/**
 * Part de l'iris (centre + 24 points de l'anneau, transformés par la matrice locale comme dessinés) qui tombe dans le contour `poly`.
 * Définition UNIQUE : lue par `verifyEye` (`iris-meets-opening`) et par le rappel du rendu (`keepInsideOpening`).
 */
export function irisShareInOpening(c: Vec, rx: number, ry: number, jac: Jacobian | null, poly: readonly Vec[]): number {
  let n = pointInPolygon(c, poly) ? 1 : 0;
  for (let i = 0; i < 24; i++) {
    const q = { x: c.x + Math.cos((i / 24) * Math.PI * 2) * rx, y: c.y + Math.sin((i / 24) * Math.PI * 2) * ry };
    if (pointInPolygon(jac ? applyTurnAbout(q, c, jac) : q, poly)) n++;
  }
  return n / 25;
}

/**
 * Passe 24 : l'ouverture DESSINÉE est la cubique des six points de contrôle tournés, pas l'image exacte de l'ouverture de face par la sphère ; près du limbe
 * (lacet 60° + azimut 22° = 82°) les deux divergent de quelques unités sur un œil de 34, et un œil presque de profil (34 de large pour un iris de 70) ne laisse
 * plus de place au centre exact. Le centre est donc ramené vers le centroïde du contour (dichotomie) jusqu'à être dedans — et, si l'iris est donné,
 * jusqu'à ce que `IRIS_FIT_MIN_SHARE` de l'iris dessiné reste visible — plus `KEEP_INSIDE_MARGIN`. Un point qui satisfait déjà la condition ne bouge pas.
 */
export function keepInsideOpening(p: Vec, g: OpeningGeometry, iris: { readonly rx: number; readonly ry: number; readonly jac: Jacobian | null } | null = null): Vec {
  const poly = openingPolygon(g);
  const ok = (q: Vec): boolean => pointInPolygon(q, poly) && (!iris || irisShareInOpening(q, iris.rx, iris.ry, iris.jac, poly) >= IRIS_FIT_MIN_SHARE);
  if (ok(p)) return p;
  const o = { x: poly.reduce((s, q) => s + q.x, 0) / poly.length, y: poly.reduce((s, q) => s + q.y, 0) / poly.length };
  if (!pointInPolygon(o, poly)) return p; // contour dégénéré (œil derrière le crâne, plié) : rien de sûr à faire
  const at = (t: number): Vec => ({ x: p.x + (o.x - p.x) * t, y: p.y + (o.y - p.y) * t });
  if (!ok(o)) { // même le centroïde ne donne pas assez d'iris (œil presque de profil, iris plus large que l'ouverture) : le point du segment qui en montre le plus, dedans
    let best = 1; let bestShare = -1;
    for (let k = 0; k <= 24; k++) { const q = at(k / 24); if (!pointInPolygon(q, poly)) continue; const sh = iris ? irisShareInOpening(q, iris.rx, iris.ry, iris.jac, poly) : 1; if (sh > bestShare + 1e-9) { bestShare = sh; best = k / 24; } }
    return at(best);
  }
  let lo = 0; let hi = 1; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (ok(at(m))) hi = m; else lo = m; }
  return at(Math.min(1, hi + (1 - hi) * KEEP_INSIDE_MARGIN));
}

/**
 * Passe 24 — épaisseur ANISOTROPE d'un ruban peint sur la surface (liner, cils d'encre) sous la matrice locale `jac` de la rotation.
 * Un ruban de largeur `w` dessiné de face le long de la direction `s` (donc de normale `n`) devient, une fois tourné, un ruban dont la direction est
 * `t = J s / |J s|` et dont la largeur MESURÉE PERPENDICULAIREMENT à `t` vaut `w · f`, avec f = |det J| / |J s| = |adj(J) t̂| (t̂ = direction TOURNÉE, unitaire).
 * Vérifié : J = diag(a, 1) → un ruban vertical se réduit de a (sa largeur est en x), un ruban horizontal garde 1. Identité → 1 exactement.
 */
export function ribbonWidthFactor(t: Vec, j: Jacobian | null): number {
  if (!j || isIdentityJac(j)) return 1;
  const n = Math.hypot(t.x, t.y) || 1; const x = t.x / n; const y = t.y / n;
  return Math.hypot(j.d * x - j.b * y, -j.c * x + j.a * y);
}

/** Vrai si la matrice locale est l'identité (œil de face) : le rendu n'ajoute alors aucune transformation. */
export const isIdentityJac = (j: Jacobian): boolean => Math.abs(j.a - 1) < 1e-9 && Math.abs(j.d - 1) < 1e-9 && Math.abs(j.b) < 1e-9 && Math.abs(j.c) < 1e-9;

/**
 * Image d'un point du REPÈRE DE L'IRIS par la matrice locale de la rotation, autour du centre `c` : exactement la transformation `turnT` que `globe-inner.ts`
 * applique à l'iris, à ses reflets, à leur halo (x' = a x + b y, y' = c x + d y, relatifs à `c`). Source unique du rendu et de `verifyEye` : avant la passe 18, la
 * vérification comparait l'iris NON comprimé à une ouverture comprimée (faux échecs de `iris-meets-opening` et `highlights-confined` à lacet 60° / azimut 22°).
 */
export function applyTurnAbout(p: Vec, c: Vec, j: Jacobian): Vec {
  const x = p.x - c.x; const y = p.y - c.y;
  return { x: c.x + j.a * x + j.b * y, y: c.y + j.c * x + j.d * y };
}

/** Demi-axes de la boîte (alignée aux axes) de l'image d'une ellipse (rx, ry) par la matrice locale : √((a rx)² + (b ry)²) et √((c rx)² + (d ry)²) — égaux à (rx, ry) à l'identité. */
export const turnedHalfExtents = (rx: number, ry: number, j: Jacobian): { readonly rx: number; readonly ry: number } =>
  ({ rx: Math.hypot(j.a * rx, j.b * ry), ry: Math.hypot(j.c * rx, j.d * ry) });

/**
 * Géométrie de l'œil telle que le rendu la dessine : enveloppe de face `g0`, ouverture tournée `turned` (modèle `sphere`, sinon `null`) et enveloppe effective `g`.
 * Source unique du rendu (`render/eye/eye.ts`) et de la vérification (`verify/eye.ts`) — qui recopiaient chacun ces lignes.
 */
export function eyeTurn(eye: EyeSpec): { readonly g0: OpeningGeometry; readonly turned: TurnedOpening | null; readonly g: OpeningGeometry } {
  const g0 = openingGeometry(eye.shape, eye.canthi); const ht = eye.headTurn;
  const turned = ht.model === 'sphere' ? turnOpening(g0, { yawDeg: ht.yawDeg, pitchDeg: ht.pitchDeg, azimuthDeg: ht.azimuthDeg, radius: eye.shape.width * ht.radiusFactor }, !ht.parallax) : null;
  return { g0, turned, g: turned ? turned.g : g0 };
}
