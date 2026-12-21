import type { MouthGeo } from '../face/mouth';
import type { MouthExt } from '../face/mouth/ext';
import { polyArea } from '../face/poly';
import type { Vec } from '../geometry/eye/primitives';

/**
 * DESCRIPTEUR GÉOMÉTRIQUE d'une bouche expressive : sept nombres sans unité (rapportés à la demi-largeur de la bouche) lus sur la GÉOMÉTRIE, jamais sur les paramètres.
 * C'est ce qui permet de juger une expression par ce qu'on voit (commissures hautes ? bouche haute ? dents ?) et de détecter deux expressions qui se confondent.
 */
export interface MouthDescriptor {
  /** Commissures au-dessus (+) ou au-dessous (−) du milieu de la fente, en demi-largeurs. */
  readonly lift: number;
  /** Écart gauche − droite des commissures (+ : la droite de l'image est plus HAUTE). */
  readonly asym: number;
  /** Hauteur / largeur de l'ouverture. */
  readonly aspect: number;
  /** Aire de la cavité en demi-largeur². */
  readonly cavity: number;
  /** Aire des dents visibles en demi-largeur². */
  readonly teeth: number;
  /** Largeur de la bouche relative au repos (1 = repos). */
  readonly width: number;
  /** Épaisseur moyenne des lèvres relative à la demi-largeur (lèvres comprimées < fines). */
  readonly lipBulk: number;
}

const mid = (c: readonly Vec[]): number => { const a = c[Math.floor(c.length / 2)] as Vec; return a.y; };

/** `ext` (si fourni) : l'épaisseur des lèvres est lue sur leurs contours FINAUX (roulement, tension, vermillon), que la géométrie de base ne voit pas. */
export function mouthDescriptor(g: MouthGeo, ext?: MouthExt): MouthDescriptor {
  const hw = Math.max(1e-6, g.halfWidth), cy = mid(g.closure), cl = g.corners.left, cr = g.corners.right;
  const hw2 = hw * hw;
  return {
    lift: (cy - (cl.y + cr.y) / 2) / hw,
    asym: (cl.y - cr.y) / hw,
    aspect: g.gapPx / (2 * hw),
    cavity: Math.abs(g.cavity.length ? polyArea(g.cavity) : 0) / hw2,
    teeth: (Math.abs(g.upperTeeth.length ? polyArea(g.upperTeeth) : 0) + Math.abs(g.lowerTeeth.length ? polyArea(g.lowerTeeth) : 0)) / hw2,
    width: g.widthScale,
    lipBulk: (ext?.lips ? Math.abs(polyArea(ext.lips.shape.upper)) + Math.abs(polyArea(ext.lips.shape.lower)) : g.areas.upper + g.areas.lower) / hw2,
  };
}

/** Vecteur normalisé pour comparer deux expressions : chaque axe est pondéré pour qu'une différence « visible à l'œil » pèse ~1. */
export const descriptorVector = (d: MouthDescriptor): number[] => [d.lift * 6, d.asym * 6, d.aspect * 3, d.cavity * 1.5, d.teeth * 1.5, (d.width - 1) * 4, d.lipBulk * 0.8];
export const descriptorDistance = (a: MouthDescriptor, b: MouthDescriptor): number => {
  const u = descriptorVector(a), v = descriptorVector(b);
  return Math.sqrt(u.reduce((s, x, i) => s + (x - (v[i] as number)) ** 2, 0));
};
