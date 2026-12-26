import { cubicAt, type Vec } from './primitives';
import type { OpeningGeometry } from './opening';
import { Lashes } from '../../schema/eye-lashes';
import { TRACED_RIMS } from './envelope-ink.data';
import type { InkMix } from './envelope-ink';

/**
 * RÉGLAGES d'un œil tracé (passe 52) : les paramètres de cils et d'épaisseur de paupière agissent sur l'encre relevée, en ÉCART aux valeurs par défaut du schéma
 * (réglages par défaut = le tracé de la référence, point pour point). `len` allonge la partie de l'encre qui dépasse le ruban (les pointes), `bend` la recourbe
 * (vers le haut en haut, vers le bas en bas), `turn` la fait pivoter vers le canthus externe ; `rim` épaissit la paupière. `count: 0` rabat les pointes.
 *
 * La déformation est un champ RADIAL autour du centre de l'ouverture : continu partout (ouverture étoilée), donc aucun contour ne se déchire.
 */
export interface LashDeform { readonly len: number; readonly bend: number; readonly turn: number }
export interface InkMod { readonly upper: LashDeform; readonly lower: LashDeform; readonly rim: number }
const NEUTRAL = Lashes.parse({});
export const NEUTRAL_LID_THICKNESS = 0.06;
type Group = { readonly count: number; readonly length: number; readonly curl: number; readonly sweep: number; readonly angleDeg: number };
const clip = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
const deformOf = (g: Group, n: Group): LashDeform => ({ len: g.count === 0 ? 0.1 : clip(g.length / n.length, 0.3, 2.2), bend: g.curl - n.curl, turn: (clip(g.sweep - n.sweep + g.angleDeg - n.angleDeg, -40, 40) * Math.PI) / 180 });
export const inkModOf = (eye: { readonly lashes: { readonly upper: Group; readonly lower: Group }; readonly lids: { readonly thickness: number } }): InkMod => ({
  upper: deformOf(eye.lashes.upper, NEUTRAL.upper), lower: deformOf(eye.lashes.lower, NEUTRAL.lower), rim: clip(eye.lids.thickness / NEUTRAL_LID_THICKNESS, 0.6, 1.7),
});
export const isNeutralMod = (m: InkMod): boolean => m.rim === 1 && [m.upper, m.lower].every((d) => d.len === 1 && d.bend === 0 && d.turn === 0);

/** Points intermédiaires : les contours relevés sont simplifiés, les déformer sommet par sommet les cassait en facettes. */
function resample(c: readonly Vec[], step: number): Vec[] {
  return c.flatMap((p, i) => {
    const q = c[(i + 1) % c.length]!; const n = Math.max(1, Math.ceil(Math.hypot(q.x - p.x, q.y - p.y) / step));
    return Array.from({ length: n }, (_, k) => ({ x: p.x + ((q.x - p.x) * k) / n, y: p.y + ((q.y - p.y) * k) / n }));
  });
}
/** Moyenne glissante circulaire de demi-fenêtre `r`. */
const blur = (v: readonly number[], r: number): number[] => v.map((_, i) => {
  let sum = 0; for (let k = -r; k <= r; k++) sum += v[(((i + k) % v.length) + v.length) % v.length]!;
  return sum / (2 * r + 1);
});
/** Longueur du VIDE (hors encre) entre les rayons `from` et `to` sur la demi-droite issue de `o` : intersections exactes avec le contour, règle pair-impair. */
function voidLength(o: Vec, nx: number, ny: number, from: number, to: number, c: readonly Vec[]): number {
  if (to <= from) return 0;
  const hits: number[] = [];
  for (let i = 0, j = c.length - 1; i < c.length; j = i++) {
    const a = c[j]!, b = c[i]!; const sa = (a.x - o.x) * ny - (a.y - o.y) * nx, sb = (b.x - o.x) * ny - (b.y - o.y) * nx;
    if (sa > 0 === sb > 0) continue;
    const t = sa / (sa - sb); const r = (a.x + (b.x - a.x) * t - o.x) * nx + (a.y + (b.y - a.y) * t - o.y) * ny; if (r > 0) hits.push(r);
  }
  hits.sort((p, q) => p - q);
  let ink = 0; for (let i = 0; i + 1 < hits.length; i += 2) ink += Math.max(0, Math.min(to, hits[i + 1]!) - Math.max(from, hits[i]!));
  return to - from - ink;
}

/**
 * Un point séparé de la paupière par un VIDE (le pli, soudé à la paupière sur les planches 13) n'est pas un cil : son poids est nul,
 * et les poids sont lissés le long du contour.
 */
export function inkDeformer(mix: InkMix, g: OpeningGeometry, m: InkMod): (contours: readonly Vec[][], upper: boolean) => Vec[][] {
  const M = 64; const side = Math.sign(g.po.x - g.pi.x) || 1;
  const c = { x: g.bbox.x + g.bbox.w / 2, y: g.bbox.y + g.bbox.h / 2 };
  const edge = (a: Vec, b: Vec, d: Vec, e: Vec, upper: boolean) => {
    const prof = upper ? TRACED_RIMS[mix.upper].upper : TRACED_RIMS[mix.lower === 'none' ? mix.upper : mix.lower].lower;
    return Array.from({ length: M }, (_, i) => {
      const p = cubicAt(a, b, d, e, i / M); const th = prof[Math.round((upper ? i / M : 1 - i / M) * (prof.length - 1))]!;
      return { a: Math.atan2(p.y - c.y, p.x - c.x), r: Math.hypot(p.x - c.x, p.y - c.y), band: (th + 0.012) * g.w };
    });
  };
  const raw = [...edge(g.pi, g.u1, g.u2, g.po, true), ...edge(g.po, g.l1, g.l2, g.pi, false)];
  const bands = blur(raw.map((q) => q.band), 6);   // profil relevé bruité : lissé, sinon les pointes rabattues se dentellent
  const ring = raw.map((q, i) => ({ ...q, band: bands[i]! })).sort((p, q) => p.a - q.a);
  const rimAt = (angle: number): { r: number; band: number } => {
    let j = ring.findIndex((q) => q.a > angle); if (j < 0) j = 0;
    const b = ring[j]!, a = ring[(j + ring.length - 1) % ring.length]!; const span = (b.a - a.a + 2 * Math.PI) % (2 * Math.PI) || 1;
    const t = ((angle - a.a + 2 * Math.PI) % (2 * Math.PI)) / span;
    return { r: a.r + (b.r - a.r) * t, band: a.band + (b.band - a.band) * t };
  };
  return (contours, upper) => {
    const step = g.w * 0.011; const d = upper ? m.upper : m.lower; const dir = upper ? 1 : -1;
    return contours.map((contour) => {
      const pts = resample(contour, step);
      const at = pts.map((p) => {
        const r = Math.hypot(p.x - c.x, p.y - c.y) || 1e-9; const nx = (p.x - c.x) / r, ny = (p.y - c.y) / r; const rim = rimAt(Math.atan2(ny, nx));
        // Pli soudé : un vide sépare le point de la paupière. La protection s'efface progressivement vers l'aile externe (40 % → 100 % de l'axe des canthus), où le pli rejoint les pointes.
        const along = (p.x - g.pi.x) / (g.po.x - g.pi.x || 1);
        // Rayons cherchés sur le contour NON rééchantillonné (mêmes arêtes, dix fois moins nombreuses).
        const gap = upper && along < 1 ? voidLength(c, nx, ny, rim.r + rim.band, r - step, contour) : 0;
        const t = clip((along - 0.4) / 0.6, 0, 1);
        return { r, nx, ny, rim, lash: gap >= 3 * step ? t * t * (3 - 2 * t) : 1 };
      });
      const weight = blur(at.map((q) => q.lash), 8);
      return pts.map((p, i) => {
        const { r, nx, ny, rim } = at[i]!; const h = r - rim.r; if (h <= 0) return p;
        const k = weight[i]!; const excess = Math.max(0, h - rim.band); const grown = excess * (1 + k * (d.len - 1));
        const r2 = rim.r + Math.min(h, rim.band) * m.rim + grown;
        const curl = k * d.bend * grown * Math.min(1, grown / (0.8 * g.hEff || 1)) * 0.6;
        // Éventail : rotation autour du centre vers le canthus externe (sens opposés en haut et en bas).
        const turn = (k * side * dir * d.turn * grown) / r2; const cos = Math.cos(turn), sin = Math.sin(turn);
        return { x: c.x + (nx * cos - ny * sin) * r2, y: c.y + (nx * sin + ny * cos) * r2 - dir * curl };
      });
    });
  };
}
