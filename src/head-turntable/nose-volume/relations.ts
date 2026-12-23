import { clamp } from './prims';

/**
 * RELATIONS ET TRANSITIONS du nez volumétrique (`docs/NOSE-RELATIONS.md`) : les réglages de raccord du schéma, lus par la face 2D,
 * agissent ICI sur le champ de distance unique (aucune surface parallèle). Chaque amplitude est un ÉCART à la valeur neutre du
 * schéma : au réglage neutre le champ est exactement celui d'avant. Constantes = choix de canon artistique, non mesurés sur sujets.
 */
export interface NoseLinks {
  /** `tip.alarBlend` : −1 = pli net entre lobule et aile, +1 = pointe et ailes fondues. */
  readonly blend: number;
  /** `bridge` : −0,4 … +0,6 ; vivacité de l'arête dorsale. */
  readonly relief: number;
  /** `junction.glabella` / `junction.orbital` : −1 = raccord net, +1 = fondu. */
  readonly glabella: number; readonly orbital: number;
  /** `junction.nasolabial` : −0,4 … +0,6 ; > 0 creuse le sillon aile-joue, < 0 l'efface. */
  readonly nasolabial: number;
  /** `base.width` / `base.depth` : −1 … +1. */
  readonly baseWidth: number; readonly baseDepth: number;
  /** `tip.highlight` rapporté à sa valeur neutre (1 = inchangé). */
  readonly shine: number;
}

export function noseLinks(p: { tip: { alarBlend: number; highlight: number }; bridge: number; junction: { glabella: number; orbital: number; nasolabial: number }; base: { width: number; depth: number } }): NoseLinks {
  return {
    blend: 2 * (p.tip.alarBlend - 0.5), relief: p.bridge - 0.4,
    glabella: 2 * (p.junction.glabella - 0.5), orbital: 2 * (p.junction.orbital - 0.5), nasolabial: p.junction.nasolabial - 0.4,
    baseWidth: p.base.width, baseDepth: 2 * (p.base.depth - 0.5), shine: p.tip.highlight / 0.5,
  };
}

/** Écartement (U) du pied d'aile et de l'assise pour `base.width` = ±1 ; recul (U) de l'arrière de la base pour `base.depth` = ±1. */
export const BASE_SPREAD = 0.007, BASE_RECESS = 0.007;
/** Profondeurs (U) aux réglages extrêmes : pli lobule-aile (`alarBlend` = 0), sillon aile-joue (`nasolabial` = 1), creux de racine (`glabella` = 0), creux orbitaire (`orbital` = 0). */
export const FOLD_DEPTH = 0.0009, NASO_DEPTH = 0.0048, ROOT_DEPTH = 0.0042, ORBIT_DEPTH = 0.0036;
/** Demi-largeurs (U) des mêmes sillons : toujours au moins 1,8 fois la profondeur (un pli, jamais une fente). */
export const FOLD_W = 0.0048, NASO_W = 0.009, ROOT_W = 0.0095, ORBIT_W = 0.0085;
/** Saillie (U) au-dessus de la joue à partir de laquelle on est « sur l'aile » : le sillon aile-joue suit ce pied réel. */
const FOOT_RISE = 0.0018;

const smooth01 = (t: number): number => { const q = clamp(t, 0, 1); return q * q * (3 - 2 * q); };
export type Sdf = (x: number, y: number, z: number) => number;


export function skinZ(f: Sdf, x: number, y: number, z0: number, z1: number): number | null {
  for (let z = z1; z >= z0; z -= 0.001) if (f(x, y, z) < 0) {
    let a = z, b = z + 0.001;
    for (let i = 0; i < 8; i++) { const m = (a + b) / 2; if (f(x, y, m) < 0) a = m; else b = m; }
    return a;
  }
  return null;
}

/**
 * Sillon : l'isosurface recule de `depth` au plus le long d'un tracé (distance mesurée de face, en x-y), profil en cloche, effilé à zéro aux
 * deux bouts. Un DÉPLACEMENT borné, pas une soustraction : il ne peut ni percer, ni couper une arête, ni laisser d'extrémité franche.
 */
export interface Groove { readonly path: readonly (readonly [number, number])[]; readonly depth: number; readonly width: number }

export function grooveField(grooves: readonly Groove[]): ((x: number, y: number) => number) | null {
  const live = grooves.filter((g) => g.depth > 0.00015 && g.path.length > 1);
  if (!live.length) return null;
  // boîte englobante de chaque tracé, élargie de sa demi-largeur : le champ est évalué à chaque voxel, hors boîte on ne calcule rien.
  const boxes = live.map((g) => { const xs = g.path.map((p) => p[0]), ys = g.path.map((p) => p[1]); return [Math.min(...xs) - g.width, Math.max(...xs) + g.width, Math.min(...ys) - g.width, Math.max(...ys) + g.width] as const; });
  return (x, y) => {
    let out = 0;
    for (let k = 0; k < live.length; k++) {
      const [x0, x1, y0, y1] = boxes[k]!;
      if (x < x0 || x > x1 || y < y0 || y > y1) continue;
      const g = live[k]!, n = g.path.length - 1;
      let best = Infinity, at = 0;
      for (let i = 0; i < n; i++) {
        const [ax, ay] = g.path[i]!, [bx, by] = g.path[i + 1]!, dx = bx - ax, dy = by - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
        const q = Math.hypot(x - ax - t * dx, y - ay - t * dy);
        if (q < best) { best = q; at = (i + t) / n; }
      }
      if (best >= g.width) continue;
      const bell = (1 - (best / g.width) ** 2) ** 2, taper = Math.sin(Math.PI * (0.06 + 0.88 * at));
      out = Math.max(out, g.depth * bell * taper);
    }
    return out;
  };
}

/** Pied réel de l'aile à la hauteur `y` : en venant de la joue, premier x où la peau dépasse la joue de `FOOT_RISE`. */
export function alarFoot(f: Sdf, face: (x: number, y: number) => number, side: -1 | 1, crest: number, y: number): [number, number] | null {
  for (let x = crest + 0.016; x > crest - 0.02; x -= 0.001) if (f(side * x, y, face(side * x, y) + FOOT_RISE) < 0) return [side * (x - 0.0015), y];
  return null;
}

/** Facteur du congé nez-visage : racine (glabelle) et flancs du tiers haut (orbites). 1 au réglage neutre. */
export function faceFillet(l: NoseLinks, y: number, side: number, rootY: number, keystoneY: number): number {
  const root = smooth01((rootY + 0.045 - y) / 0.045);
  // fenêtre orbitaire BORNÉE des deux côtés : un congé élargi loin du nez débordait de la boîte du champ (plaques rectangulaires).
  const orbit = smooth01((keystoneY + 0.025 - y) / 0.05) * smooth01((side - 0.012) / 0.014) * (1 - smooth01((side - 0.03) / 0.012));
  // vers le haut du réglage le congé comble ; vers le bas il se resserre ET un creux est posé (`grooveField`).
  return clamp(1 + 1.1 * l.glabella * root, 0.3, 2.1) * clamp(1 + (l.orbital > 0 ? 0.3 : 0.7) * l.orbital * orbit, 0.3, 1.3);
}
