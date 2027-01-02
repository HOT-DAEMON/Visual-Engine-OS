import type { HeadTurnSpec, V3 } from '../types';
import { noseVolume } from './mesh';
import { clamp } from './prims';

/**
 * RELATION POINTE → COLUMELLE → SEPTUM DESSINÉE (`docs/NOSE-P2-RELATIONS-2.md`). En aplat, tout le dessous du nez avait UN seul ton : la columelle
 * n'existait pas. Comme un animateur, on pose sur elle une lumière RÉFLÉCHIE : une bande en sablier, évasée sous la pointe (lobule infratipien), pincée
 * au milieu, rouverte aux pieds qui rejoignent le septum. Elle suit la vraie columelle du champ (axe, largeur) ; ses deux bords SONT les deux transitions.
 * Les proportions sont des choix de dessin, non mesurés sur des sujets.
 */
/** Demi-largeur de la bande en multiples de la demi-largeur de columelle : pieds, taille (et sa position 0 pied → 1 pointe), lobule infratipien. */
const FOOT = 1.75, WAIST = 0.85, WAIST_AT = 0.45, TOP = 1.4;
/** Normale vers le bas (+y) à partir de laquelle une surface fait partie du dessous, et rampe. */
const DOWN = 0.3, DOWN_EASE = 0.025;
/** Demi-largeur (U) du bord : anticrénelage. Longueur (U) sur laquelle la bande s'éteint aux deux bouts. */
const EDGE = 0.0009, END = 0.005;
const ease = (a: number, b: number, v: number): number => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/** Part 0 … 1 de columelle au point `p` de normale `n` (repère tête). Nulle hors du dessous et dans les narines. */
export function columellaBand(spec: HeadTurnSpec, p: V3, n: V3): number {
  const F = noseVolume(spec).field, A = F.anchors, [c0, c1, c2] = A.columella;
  const down = ease(DOWN - DOWN_EASE, DOWN + DOWN_EASE, n.y);
  if (down <= 0) return 0;
  const t = (p.z - c2.z) / Math.max(1e-4, c0.z - c2.z);
  if (p.z < c2.z - END || p.z > c0.z + END) return 0;
  const u = clamp(t, 0, 1), axis = p.z < c1.z ? c2.x + (c1.x - c2.x) * clamp((p.z - c2.z) / Math.max(1e-4, c1.z - c2.z), 0, 1) : c1.x + (c0.x - c1.x) * clamp((p.z - c1.z) / Math.max(1e-4, c0.z - c1.z), 0, 1);
  const k = u < WAIST_AT ? FOOT + (WAIST - FOOT) * ease(0, WAIST_AT, u) : WAIST + (TOP - WAIST) * ease(WAIST_AT, 1, u);
  const half = k * A.columellaHalf, side = 1 - ease(half - EDGE, half + EDGE, Math.abs(p.x - axis));
  if (side <= 0 || p.y < F.floor(p.z) - 0.02) return 0;
  const clear = ease(0, 0.0016, F.cavity(p.x, p.y, p.z).d);   // la bande borde les narines, elle ne les couvre pas
  return side * down * clear * ease(c2.z - END, c2.z + END, p.z) * (1 - ease(c0.z - END, c0.z + END, p.z));
}
/** Part de la peau éclairée reportée dans l'ombre de la columelle (lumière réfléchie). */
export const REFLECTED = 0.42;
