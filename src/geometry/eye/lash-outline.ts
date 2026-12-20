import type { Lash } from './lashes';
import { cubicAt, cubicDeriv, norm, type Vec } from './primitives';

/**
 * CONTOUR D'UN CIL — source unique du dessin (`render/eye/lashes-render.ts`) ET de la mesure de pénétration dans l'ouverture (`lash-clearance.ts`, règle `lower-lash-bodies-hidden-by-lid`).
 * Avant la passe 47 le rendu calculait ces bords seul et le dégagement les approchait par « ligne médiane + demi-largeur dans toutes les directions » : borne prudente, mais fausse pour une mèche large dont
 * la base est perpendiculaire au bord (sa largeur court LE LONG de la paupière, pas vers l'œil). Les formules sont déplacées telles quelles : le SVG du rendu est identique octet pour octet.
 */
/** Épaisseur minimale d'un cil (unités de l'œil) : plancher partagé par le tirage, la réduction anisotrope de la rotation et l'amincissement du dégagement (défini ici : ni cycle ni copie). */
export const LASH_MIN_WIDTH = 0.3;

export interface LashEdges { readonly nx: number; readonly ny: number; readonly bl: Vec; readonly br: Vec; readonly c1: Vec; readonly c2: Vec }

/** Bords (gauche/droite) et normale d'un cil quadratique — partagés par le remplissage et le liseré de brillance. */
export function lashEdges(l: Lash): LashEdges {
  const dx = l.ctrl.x - l.base.x;
  const dy = l.ctrl.y - l.base.y;
  const n = Math.hypot(dx, dy) || 1;
  const nx = -dy / n;
  const ny = dx / n;
  const hw = l.baseWidth / 2;
  const ctrlFactor = 0.75 - 0.6 * l.tipSharpness;
  return {
    nx,
    ny,
    bl: { x: l.base.x + nx * hw, y: l.base.y + ny * hw },
    br: { x: l.base.x - nx * hw, y: l.base.y - ny * hw },
    c1: { x: l.ctrl.x + nx * hw * ctrlFactor, y: l.ctrl.y + ny * hw * ctrlFactor },
    c2: { x: l.ctrl.x - nx * hw * ctrlFactor, y: l.ctrl.y - ny * hw * ctrlFactor },
  };
}

/** Bords gauche / droite d'un cil CUBIQUE (cils longs, courbés) : demi-largeur décroissante `(1 − s)^(0,7 + 0,5 · tipSharpness)` en `steps + 1` points. */
export function cubicSides(l: Lash, steps = 9): { left: Vec[]; right: Vec[] } {
  const c2 = l.ctrl2 as Vec;
  const left: Vec[] = [];
  const right: Vec[] = [];
  const p = 0.7 + 0.5 * l.tipSharpness;
  for (let i = 0; i <= steps; i++) {
    const s = i / steps;
    const c = cubicAt(l.base, l.ctrl, c2, l.tip, s);
    const t = norm(cubicDeriv(l.base, l.ctrl, c2, l.tip, s));
    const hw = (l.baseWidth / 2) * (1 - s) ** p;
    left.push({ x: c.x - t.y * hw, y: c.y + t.x * hw });
    right.push({ x: c.x + t.y * hw, y: c.y - t.x * hw });
  }
  return { left, right };
}

const quad = (a: Vec, c: Vec, b: Vec, t: number): Vec => { const u = 1 - t; return { x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, y: u * u * a.y + 2 * u * t * c.y + t * t * b.y }; };

/** Points du contour RÉELLEMENT dessiné, de la racine à la pointe, des deux côtés. `from` ∈ [0, 1] : début de la zone échantillonnée (0 = racine). */
export function lashOutlinePoints(l: Lash, samples: number, from = 0): Vec[] {
  const out: Vec[] = [];
  if (l.ctrl2) {
    const { left, right } = cubicSides(l, samples);
    const k = Math.floor(from * samples);
    for (let i = k; i <= samples; i++) out.push(left[i] as Vec, right[i] as Vec);
    return out;
  }
  const e = lashEdges(l);
  for (let i = 0; i <= samples; i++) {
    const t = from + ((1 - from) * i) / samples;
    out.push(quad(e.bl, e.c1, l.tip, t), quad(e.br, e.c2, l.tip, t));
  }
  return out;
}
