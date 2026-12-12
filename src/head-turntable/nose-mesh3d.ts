import { bumpMesh, gridMesh, PART, type Mesh } from './mesh';
import { v3 } from './math';
import { sectionAt } from './sections';
import type { HeadTurnSpec, V3 } from './types';
import type { Knot, Lobule3d, NoseRegions3d } from './nose-regions3d';

/**
 * MAILLAGES DU NEZ 3D PAR RÉGIONS (données : `nose-regions3d.ts`). Trois pièces `PART.bump` (même groupe de contour que la tête : aucun trait entre elles et la peau) :
 *  0. la PAROI BASSE (« jupe ») : silhouette 2D entière, abaissée sous le lobule ; elle relie l'arête aux ailes ;
 *  1. la BOSSE DORSALE : profil z inchangé (nœuds de `noseKnots`), demi-largeur = paroi 2D, centre = axe 2D (déviation), section aplatie selon la largeur de l'arête, columelle en bas ;
 *  2. le LOBULE : super-ellipsoïde (contour de face = super-ellipse 2D du lobule), ou deux dômes si la pointe est bifide.
 * Le lobule est RECULÉ jusqu'à ne jamais dépasser le profil de la bosse (`lobuleDepth`) : la silhouette de profil reste celle du moteur de crâne (règle `nose3d.lobule-in-profile`).
 */

/** Profondeur (demi-axe z) du lobule : 0,8 × son demi-axe horizontal (lobule à peine moins profond que large ; choix de canon, non mesuré). */
export const LOBULE_DEPTH = 0.8;
/** Bifidité : chaque dôme est déporté de 0,5 × rx × cleft et rétréci de 32 % × cleft (encoche lisible de face, voir planche 03 de nez-3d). */
const CLEFT_SHIFT = 0.5, CLEFT_SHRINK = 0.32;

function knotAt(k: readonly Knot[], y: number, col: 1 | 2 | 3 | 4 | 5): number {
  if (y <= k[0]![0]) return k[0]![col];
  for (let i = 0; i + 1 < k.length; i++) { const a = k[i]!, b = k[i + 1]!; if (y <= b[0]) return a[col] + (b[col] - a[col]) * ((y - a[0]) / (b[0] - a[0] || 1)); }
  return k[k.length - 1]![col];
}

/** Bosse dorsale (arête, parois, columelle ; creusée sous la pointe, où le lobule porte le volume). */
export function dorsalBump(spec: HeadTurnSpec, r: NoseRegions3d): Mesh {
  const k = r.knots, y0 = k[0]![0], y1 = k[k.length - 1]![0];
  return bumpMesh(spec, y0, y1, (y) => (knotAt(k, y, 1) - sectionAt(spec, y).zf) * knotAt(k, y, 5), (y) => knotAt(k, y, 2), 17, 60, (y) => knotAt(k, y, 3), (y) => knotAt(k, y, 4));
}

/** Paroi latérale basse (« jupe ») : bosse historique (silhouette 2D) abaissée sous le lobule, sur laquelle les ailes restent à demi posées comme sur la planche. */
export function skirtBump(spec: HeadTurnSpec, r: NoseRegions3d): Mesh {
  const s = r.skirt, y0 = s[0]![0], y1 = s[s.length - 1]![0];
  const at = (y: number, col: 1 | 2): number => { if (y <= s[0]![0]) return s[0]![col]; for (let i = 0; i + 1 < s.length; i++) { const a = s[i]!, b = s[i + 1]!; if (y <= b[0]) return a[col] + (b[col] - a[col]) * ((y - a[0]) / (b[0] - a[0] || 1)); } return s[s.length - 1]![col]; };
  return bumpMesh(spec, y0, y1, (y) => (knotAt(r.knots, y, 1) - sectionAt(spec, y).zf) * at(y, 2), (y) => at(y, 1));
}

/** Puissance signée : la paramétrisation d'une super-ellipse. */
const sp = (c: number, p: number): number => Math.sign(c) * Math.pow(Math.abs(c), p);

/** Dômes du lobule (un, ou deux si bifide) : centre x et demi-axe horizontal. */
export function lobuleDomes(l: Lobule3d): { x: number; rx: number }[] {
  if (l.cleft <= 0) return [{ x: l.x, rx: l.rx }];
  const d = CLEFT_SHIFT * l.rx * l.cleft, rx = l.rx * (1 - CLEFT_SHRINK * l.cleft);
  return [{ x: l.x - d, rx }, { x: l.x + d, rx }];
}

/** Point du super-ellipsoïde (v ∈ [−π/2, π/2] vertical, u ∈ [0, 2π[ autour) : contour de face = super-ellipse d'exposant e, section horizontale = ellipse. */
const lobulePoint = (c: V3, rx: number, ry: number, rz: number, e: number, v: number, u: number): V3 => {
  const cv = sp(Math.cos(v), 2 / e);
  return v3(c.x + rx * cv * Math.cos(u), c.y + ry * sp(Math.sin(v), 2 / e), c.z + rz * cv * Math.sin(u));
};

/**
 * Centre z du lobule : le plus avancé possible SANS dépasser le profil de la bosse (z avant du profil à chaque hauteur couverte par le lobule).
 * Retourne le z du centre ; `front(y)` = z avant du profil.
 */
export function lobuleDepth(l: Lobule3d, front: (y: number) => number): number {
  const rz = LOBULE_DEPTH * l.rx; let z = Infinity;
  for (let i = 0; i <= 512; i++) { const v = -Math.PI / 2 + (Math.PI * i) / 512, y = l.y + l.ry * sp(Math.sin(v), 2 / l.e), reach = rz * sp(Math.cos(v), 2 / l.e); z = Math.min(z, front(y) - reach); }
  return z - 1e-4;   // 1e-4 U (0,02 px à 240 px/U) de marge : l'échantillonnage (513 hauteurs ; la vérification en échantillonne 1 024, autrement) ne garantit pas le contact exact entre deux échantillons
}

/** Maillages du lobule. */
export function lobuleMeshes(r: NoseRegions3d): Mesh[] {
  const l = r.lobule, front = (y: number): number => knotAt(r.knots, y, 1), zc = lobuleDepth(l, front), rz = LOBULE_DEPTH * l.rx, nu = 14, nv = 28;
  return lobuleDomes(l).map((d) => {
    const c = v3(d.x, l.y, zc), rows: V3[][] = [];
    for (let i = 0; i <= nu; i++) { const v = -Math.PI / 2 + (Math.PI * i) / nu; rows.push(Array.from({ length: nv }, (_, j) => lobulePoint(c, d.rx, l.ry, rz, l.e, v, (2 * Math.PI * j) / nv))); }
    return gridMesh(PART.bump, rows, true, () => c);
  });
}

/** z avant du profil du nez à la hauteur y (nœuds de la bosse) : lu par la vérification. */
export const profileFront = (r: NoseRegions3d, y: number): number => knotAt(r.knots, y, 1);
