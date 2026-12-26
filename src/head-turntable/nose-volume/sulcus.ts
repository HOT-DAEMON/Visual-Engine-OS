import type { V3 } from '../types';
import { clamp } from './prims';

/**
 * SILLON ALAIRE (`docs/NOSE-ALAR-SULCUS.md`) : le pli qui sépare le lobule de l'aile de la paroi latérale et de la joue. C'est LA ligne qui fait lire
 * une aile (en virgule vue de profil). Une seule courbe, définie dans le plan de profil (z, y) sur l'aile réelle : la GÉOMÉTRIE la creuse
 * (`sdf.ts`) et le DESSIN la souligne (`paint.ts`), ils ne peuvent donc pas se contredire. `groove.depth` règle sa force, `groove.length`
 * jusqu'où elle remonte vers la pointe. Les cotes sont des choix de canon artistique, non mesurés sur des sujets.
 */
export interface SulcusWing { readonly side: -1 | 1; readonly c: V3; readonly ex: number; readonly ey: number; readonly ez: number }

/** Points de contrôle en (avancée en demi-profondeurs d'aile, hauteur en demi-hauteurs ; y croît vers le bas), du pied (arrière) vers la pointe (avant). */
const CONTROL: readonly (readonly [number, number])[] = [[-0.5, 0.8], [-0.55, 0.1], [-0.38, -0.45], [0, -0.74], [0.42, -0.74], [0.74, -0.48], [0.95, 0]];
/** Points par segment de la spline. */
const STEPS = 4;

/** Courbe échantillonnée [z, y] (Catmull-Rom sur les points de contrôle). */
export function sulcusPath(g: SulcusWing): [number, number][] {
  const at = (i: number): readonly [number, number] => CONTROL[clamp(i, 0, CONTROL.length - 1)]!;
  const out: [number, number][] = [];
  for (let i = 0; i + 1 < CONTROL.length; i++) for (let s = 0; s < STEPS; s++) {
    const t = s / STEPS, p = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const cr = (k: 0 | 1): number => 0.5 * (2 * p[1]![k] + (p[2]![k] - p[0]![k]) * t + (2 * p[0]![k] - 5 * p[1]![k] + 4 * p[2]![k] - p[3]![k]) * t * t + (3 * p[1]![k] - p[0]![k] - 3 * p[2]![k] + p[3]![k]) * t * t * t);
    out.push([g.c.z + cr(0) * g.ez, g.c.y + cr(1) * g.ey]);
  }
  const last = at(CONTROL.length - 1);
  out.push([g.c.z + last[0] * g.ez, g.c.y + last[1] * g.ey]);
  return out;
}

/** Distance (U) de (z, y) à la courbe et abscisse 0 (pied) … 1 (côté pointe) du point le plus proche. */
export function sulcusDistance(path: readonly (readonly [number, number])[], z: number, y: number): { d: number; at: number } {
  let d = Infinity, at = 0;
  const n = path.length - 1;
  for (let i = 0; i < n; i++) {
    const [az, ay] = path[i]!, [bz, by] = path[i + 1]!, dz = bz - az, dy = by - ay, t = clamp(((z - az) * dz + (y - ay) * dy) / (dz * dz + dy * dy || 1), 0, 1);
    const q = Math.hypot(z - az - t * dz, y - ay - t * dy);
    if (q < d) { d = q; at = (i + t) / n; }
  }
  return { d, at };
}

/** Effilage le long de la courbe : le pied s'éteint dans la joue ; vers la pointe, `length` règle où la traîne meurt. */
export function sulcusTaper(at: number, length: number): number {
  const s = (a: number, b: number, v: number): number => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const end = 0.72 + 0.28 * length;
  return s(0, 0.14, at) * (1 - s(end - 0.2, end, at));
}

/** Part 0 … 1 « sur le flanc de l'aile » : nulle sur le lobule, le dos et la columelle, et de l'autre côté du nez. */
export function sulcusGate(side: -1 | 1, x: number, tipX: number, tipHalf: number): number {
  const t = clamp(((x - tipX) * side - 0.6 * tipHalf) / (0.7 * tipHalf), 0, 1);
  return t * t * (3 - 2 * t);
}

/** Force du sillon : un nez a toujours un pli alaire, `groove.depth` le règle de marqué à profond ; 0 l'efface (rampe courte, sans saut). */
export const sulcusStrength = (depth: number): number => Math.min(1, Math.max(0, depth) * 8) * (0.55 + 0.65 * Math.max(0, depth));

/** Profondeur (U) du sillon à force 1, sa demi-largeur, le bombé (U) du lobule de l'aile et la largeur du bord arrondi de ce bombé. */
export const SULCUS_DEPTH = 0.0052, SULCUS_W = 0.0105, ALAR_BULGE = 0.003, BULGE_EDGE = 0.014;
/** Fermeture du contour du lobule sous la courbe (avancée, hauteur), du côté pointe vers le pied. */
const CLOSING: readonly (readonly [number, number])[] = [[0.8, 0.75], [0.1, 1.05]];

/** Distance SIGNÉE (U, positive dedans) de (z, y) au contour fermé du lobule. */
export function lobuleInside(ring: readonly (readonly [number, number])[], z: number, y: number): number {
  let inside = false, d = Infinity;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [az, ay] = ring[i]!, [bz, by] = ring[j]!, dz = bz - az, dy = by - ay, t = clamp(((z - az) * dz + (y - ay) * dy) / (dz * dz + dy * dy || 1), 0, 1);
    d = Math.min(d, Math.hypot(z - az - t * dz, y - ay - t * dy));
    if ((ay > y) !== (by > y) && z < az + ((y - ay) / (by - ay)) * dz) inside = !inside;
  }
  return inside ? d : -d;
}

/**
 * Déplacement de l'isosurface (U, + = creusé, − = bombé) : creux en cloche le long du sillon, et bombé du lobule DANS le contour fermé par ce sillon
 * (bord arrondi, sommet au centre : l'aile devient un volume délimité, pas une ligne posée sur un flanc plat). `null` si le réglage est nul : le champ reste celui d'avant.
 */
export function sulcusField(wings: readonly SulcusWing[], tipX: number, tipHalf: number, depth: number, length: number): ((x: number, y: number, z: number) => number) | null {
  const k = sulcusStrength(depth);
  if (k <= 0) return null;
  const parts = wings.map((g) => { const path = sulcusPath(g); return { g, path, ring: [...path, ...CLOSING.map(([u, v]): [number, number] => [g.c.z + u * g.ez, g.c.y + v * g.ey])] }; });
  return (x, y, z) => {
    const { g, path, ring } = parts[x < tipX ? 0 : 1]!;
    if (Math.abs(y - g.c.y) > g.ey * 1.3 + SULCUS_W || Math.abs(z - g.c.z) > g.ez * 1.2 + SULCUS_W) return 0;
    const gate = sulcusGate(g.side, x, tipX, tipHalf);
    if (gate <= 0) return 0;
    const { d, at } = sulcusDistance(path, z, y);
    const groove = d < SULCUS_W ? (1 - (d / SULCUS_W) ** 2) ** 2 * sulcusTaper(at, length) : 0;
    const q = clamp(lobuleInside(ring, z, y) / BULGE_EDGE, 0, 1), crest = Math.max(0, 1 - ((z - g.c.z) / g.ez) ** 2 - ((y - g.c.y) / g.ey) ** 2);
    return gate * k * (SULCUS_DEPTH * groove - ALAR_BULGE * q * q * (3 - 2 * q) * (0.75 + 0.25 * crest));
  };
}

/**
 * COURONNE DE L'AILE : borne haute du lobule de l'aile sur les flancs, prise sur l'arc du sillon. Vue de profil, l'aile est un DÔME en virgule (haut au
 * milieu, redescendant vers la joue en arrière et vers la pointe en avant), pas une bande horizontale de la pointe à la joue. Retourne une distance signée
 * positive AU-DESSUS de l'arc, à combiner par maximum avec les volumes de l'aile (lobule, rebord, crus) ; très négative hors des flancs ou si le sillon est nul.
 */
export function alarCrown(wings: readonly SulcusWing[], tipX: number, tipHalf: number, depth: number): (x: number, y: number, z: number) => number {
  const k = Math.min(1, Math.max(0, depth) * 8);
  const sm = (t: number): number => { const q = clamp(t, 0, 1); return q * q * (3 - 2 * q); };
  return (x, y, z) => {
    const g = wings[x < tipX ? 0 : 1]!, gate = k * sulcusGate(g.side, x, tipX, tipHalf);
    if (gate <= 0) return -1;
    const u = (z - g.c.z) / g.ez;   // avancée en demi-profondeurs d'aile
    // dôme : sommet à u = 0,15 ; il redescend de part et d'autre (plus vite vers la joue)
    const fall = u < 0.15 ? 1.25 * sm((0.15 - u) / 0.75) : 0;
    const out = ((x - tipX) * g.side - (g.c.x - tipX) * g.side) / g.ex;   // vers le bord externe, en demi-largeurs d'aile
    const top = g.c.y - g.ey * (0.86 - fall - 0.42 * sm(out / 1.1));
    const open = gate * (1 - sm((u - 0.25) / 0.6));   // vers la pointe la couronne s’efface : couper là creusait un puits pointe–aile
    return open * (top - y) - (1 - open) * 0.04;
  };
}

/**
 * PIED DE LA PAROI LATÉRALE : sur les flancs, la pyramide garde sa section de supra-pointe et descend jusque DERRIÈRE l'aile (qui la recouvre). Avant,
 * elle se resserrait et s'arrêtait à la hauteur de la pointe : étagère horizontale de la pointe à la joue. Au plan médian rien ne change (`gate` = 0 :
 * elle se fond dans le lobule). `gate` = part « flanc » du point, `end` = hauteur où la pyramide s'arrête.
 */
export function sidewallFoot(wings: readonly SulcusWing[], tipX: number, tipHalf: number, depth: number, end: number): (x: number, z: number) => { gate: number; end: number } {
  const k = Math.min(1, Math.max(0, depth) * 8);
  return (x, z) => {
    const g = wings[x < tipX ? 0 : 1]!, t = clamp((z - g.c.z - 0.1 * g.ez) / (0.7 * g.ez), 0, 1);
    const gate = k * sulcusGate(g.side, x, tipX, tipHalf) * (1 - t * t * (3 - 2 * t));   // derrière l'aile seulement : devant, les narines restent lisibles
    return { gate, end: end + gate * Math.max(0, g.c.y + 0.95 * g.ey - end) };
  };
}
