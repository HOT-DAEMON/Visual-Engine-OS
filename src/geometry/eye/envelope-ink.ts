import { TRACED_INK, TRACED_RIMS } from './envelope-ink.data';
import { TRACED_SHAPES, type TracedFamily } from './opening-families';
import { cubicAt, type Vec } from './primitives';
import type { OpeningGeometry } from './opening';
import { inkDeformer, isNeutralMod, type InkMod } from './ink-deform';

/**
 * ENCRE D'ENVELOPPE TRACÉE (passe 51) : paupières, cils et pli d'une famille de forme, relevés pixel par pixel sur sa référence (`envelope-ink.data.ts`).
 * Chaque point est ATTACHÉ aux bords de l'ouverture : il se déplace avec l'écart entre la courbe réelle (inclinaison, ligne des canthi, arrondi des coins,
 * creux bas, rotation de tête) et la courbe neutre du relevé. Aux réglages neutres l'écart est nul : le dessin est celui de la référence.
 */
export const isTraced = (style: string): style is TracedFamily => Object.prototype.hasOwnProperty.call(TRACED_SHAPES, style);
const N = 20;

function warpedInk(style: TracedFamily, g: OpeningGeometry): Vec[][] {
  const T = TRACED_SHAPES[style]; const { s, w, hEff } = g;
  const at = (nx: number, ny: number): Vec => ({ x: (-s * w) / 2 + s * nx * w, y: (ny - 0.5) * hEff });
  const n = (p: readonly [number, number]): Vec => at(p[0], p[1]);
  const anchors: { p: Vec; dx: number; dy: number }[] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    for (const [a, b] of [
      [cubicAt(n(T.pi), n(T.u1), n(T.u2), n(T.po), t), cubicAt(g.pi, g.u1, g.u2, g.po, t)],
      [cubicAt(n(T.po), n(T.l1), n(T.l2), n(T.pi), t), cubicAt(g.po, g.l1, g.l2, g.pi, t)],
    ] as const) anchors.push({ p: a, dx: b.x - a.x, dy: b.y - a.y });
  }
  const soft = (hEff * 0.08) ** 2 || 1;
  const warp = (p: Vec): Vec => {
    let sx = 0, sy = 0, sw = 0;
    for (const a of anchors) { const d = (p.x - a.p.x) ** 2 + (p.y - a.p.y) ** 2 + soft; const k = 1 / (d * d); sx += a.dx * k; sy += a.dy * k; sw += k; }
    return { x: p.x + sx / sw, y: p.y + sy / sw };
  };
  return TRACED_INK[style].map((c) => { const out: Vec[] = []; for (let i = 0; i < c.length; i += 2) out.push(warp(at(c[i]!, c[i + 1]!))); return out; });
}

/**
 * COMPOSITION : une enveloppe se découpe en trois composants atomiques — paupière haute (et ses cils), traits du bas, pli — pris chacun sur n'importe quelle
 * famille relevée et posés sur N'IMPORTE QUELLE ouverture (la déformation ci-dessus fait le transfert). `'none'` = composant absent.
 */
export interface InkMix { readonly upper: TracedFamily; readonly lower: TracedFamily | 'none'; readonly crease: TracedFamily | 'none' }
export type InkPart = 'upper' | 'lower' | 'crease' | 'both';
/** Mélange effectif d'un œil : `shape.ink` explicite, sinon l'enveloppe de sa propre famille tracée ; `null` = paupières et cils procéduraux. */
export const inkMixOf = (shape: { readonly style: string; readonly ink?: InkMix | null }): InkMix | null =>
  shape.ink ?? (isTraced(shape.style) ? { upper: shape.style, lower: shape.style, crease: shape.style } : null);

const insideFlat = (x: number, y: number, c: readonly number[]): boolean => {
  let in_ = false; for (let i = 0, j = c.length - 2; i < c.length; j = i, i += 2) { const ax = c[i]!, ay = c[i + 1]!, bx = c[j]!, by = c[j + 1]!; if ((ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) in_ = !in_; }
  return in_;
};
/** Pour chaque contour : l'indice du contour EXTÉRIEUR qui le porte s'il est un jour (inclus un nombre impair de fois), sinon `null`. */
export function holeOwners(list: readonly (readonly number[])[]): (number | null)[] {
  const around = list.map((c, i) => list.map((_, j) => j).filter((j) => j !== i && insideFlat(c[0]!, c[1]!, list[j]!)));
  return around.map((outer) => (outer.length % 2 === 0 ? null : outer.find((j) => around[j]!.length === outer.length - 1) ?? null));
}

const cache = new Map<TracedFamily, InkPart[]>();
/** Rôle de chaque contour relevé, lu dans son repère : détaché au-dessus = pli ; sinon le bord (haut / bas) dont ses points sont les plus proches ; `both` = à cheval. */
export function inkParts(f: TracedFamily): readonly InkPart[] {
  const hit = cache.get(f); if (hit) return hit;
  const T = TRACED_SHAPES[f]; const n = (p: readonly [number, number]): Vec => ({ x: p[0], y: p[1] * T.aspect });
  const up: Vec[] = [], lo: Vec[] = [];
  for (let i = 0; i <= 40; i++) { up.push(cubicAt(n(T.pi), n(T.u1), n(T.u2), n(T.po), i / 40)); lo.push(cubicAt(n(T.po), n(T.l1), n(T.l2), n(T.pi), i / 40)); }
  const d = (p: Vec, c: readonly Vec[]): number => c.reduce((m, q) => Math.min(m, Math.hypot(p.x - q.x, p.y - q.y)), Infinity);
  const raw = TRACED_INK[f].map((c): InkPart => {
    let nUp = 0, gap = Infinity, above = true; const count = c.length / 2;
    for (let i = 0; i < c.length; i += 2) {
      const p = { x: c[i]!, y: c[i + 1]! * T.aspect }; const a = d(p, up), b = d(p, lo);
      if (a <= b) nUp++; gap = Math.min(gap, a); if (p.y > up.reduce((m, q) => (Math.abs(q.x - p.x) < Math.abs(m.x - p.x) ? q : m)).y) above = false;
    }
    let x0 = Infinity, x1 = -Infinity; for (let i = 0; i < c.length; i += 2) { x0 = Math.min(x0, c[i]!); x1 = Math.max(x1, c[i]!); }
    if (above && gap > 0.04 && x1 - x0 > 0.15) return 'crease';   // un pli est un ARC détaché ; un éclat de cil isolé reste avec la paupière
    const share = nUp / count; return share >= 0.75 ? 'upper' : share <= 0.25 ? 'lower' : 'both';
  });
  const roles = holeOwners(TRACED_INK[f]).map((o, i) => raw[o ?? i]!);   // un JOUR (contour dans un contour) voyage avec son porteur, jamais seul
  cache.set(f, roles); return roles;
}

/** Planche 13 : le pli est SOUDÉ au tracé de la paupière haute — on n'en emprunte jamais un second. */
export const hasWeldedFold = (f: TracedFamily): boolean => TRACED_SHAPES[f].ref === '13';
/** Distance (fraction de la largeur) sous laquelle un pli emprunté double un trait que la paupière haute porte déjà. */
export const FOLD_CLEARANCE = 0.075;
/** Deux plis voisins se lisent comme une erreur : un pli emprunté dont plus de 30 % longe la paupière haute (ou son propre arc) est retiré. */
function dropDoubledFold(folds: Vec[][], lid: readonly Vec[][], w: number): Vec[][] {
  const pts = lid.flat(); const r2 = (FOLD_CLEARANCE * w) ** 2;
  return folds.filter((c) => c.filter((p) => pts.some((q) => (p.x - q.x) ** 2 + (p.y - q.y) ** 2 < r2)).length <= 0.3 * c.length);
}

export function tracedInk(mix: InkMix | null, g: OpeningGeometry, mod: InkMod | null = null): Vec[][] | null {
  if (!mix) return null;
  const bend = mod && !isNeutralMod(mod) ? inkDeformer(mix, g, mod) : null;
  const take = (f: TracedFamily | 'none', want: 'upper' | 'lower' | 'crease'): Vec[][] => {
    if (f === 'none') return [];
    const roles = inkParts(f);
    // Un contour à cheval (`both`, coins reliés) reste ENTIER avec sa paupière haute : le couper laissait des éclats en travers de l'iris.
    const got = warpedInk(f, g).filter((_, i) => roles[i] === want || (want === 'upper' && roles[i] === 'both'));
    return got;
  };
  const upper = take(mix.upper, 'upper'); const lower = take(mix.lower, 'lower'); const folds = take(mix.crease, 'crease');
  // Le pli est jugé sur les contours relevés (peu de points) ; la déformation, qui les rééchantillonne, vient ensuite.
  const kept = mix.crease === mix.upper ? folds : hasWeldedFold(mix.upper) ? [] : dropDoubledFold(folds, upper, g.w);
  return bend ? [...bend(upper, true), ...bend(lower, false), ...kept] : [...upper, ...lower, ...kept];
}

/** Épaisseur maximale du filet inférieur (fraction de la largeur) : les vrais traits du bas sont dans l'encre relevée ; au-delà il se lirait comme un second contour. */
export const LOWER_RIM_MAX = 0.014;

/**
 * RUBANS DE PAUPIÈRE : la continuité d'un canthus à l'autre. Chaque ruban suit le bord RÉEL de l'ouverture (donc aucun jour ni débord entre la sclère et l'encre),
 * avec l'épaisseur mesurée sur la référence (`TRACED_RIMS`) ; là où elle n'a pas d'encre (bas), il reste un filet effilé qui ferme l'œil.
 */
export function tracedRims(mix: InkMix | null, g: OpeningGeometry, mod: InkMod | null = null): { upper: Vec[]; lower: Vec[] } | null {
  if (!mix) return null;
  const overlap = 0.006 * g.w; const M = 48; const side = Math.sign(g.po.x - g.pi.x) || 1;
  // Normale vers l'EXTÉRIEUR fixée par le sens de parcours (interne → externe), jamais par un centre : sur un bord en S elle se retournait et le ruban se vrillait.
  const ribbon = (a: Vec, b: Vec, profile: readonly number[], out: 1 | -1, max = Infinity): Vec[] => {
    const inner: Vec[] = [], outer: Vec[] = [];
    for (let i = 0; i <= M; i++) {
      const t = i / M; const p = cubicAt(g.pi, a, b, g.po, t); const q = cubicAt(g.pi, a, b, g.po, Math.min(1, t + 0.01)), r = cubicAt(g.pi, a, b, g.po, Math.max(0, t - 0.01));
      const len = Math.hypot(q.x - r.x, q.y - r.y) || 1; const nx = (out * side * (q.y - r.y)) / len, ny = (-out * side * (q.x - r.x)) / len;
      const u = t * (profile.length - 1); const k = Math.min(profile.length - 2, Math.floor(u));
      const th = Math.min(max, profile[k]! + (profile[k + 1]! - profile[k]!) * (u - k)) * g.w * (mod?.rim ?? 1); const taper = Math.min(1, Math.min(t, 1 - t) * 14);
      inner.push({ x: p.x - nx * overlap * taper, y: p.y - ny * overlap * taper }); outer.push({ x: p.x + nx * th, y: p.y + ny * th });
    }
    return [...inner, ...outer.reverse()];
  };
  return { upper: ribbon(g.u1, g.u2, TRACED_RIMS[mix.upper].upper, 1), lower: ribbon(g.l2, g.l1, TRACED_RIMS[mix.lower === 'none' ? mix.upper : mix.lower].lower, -1, LOWER_RIM_MAX) };
}

/** Cosinus sous lequel un sommet est un COIN (pointe de cil) : gardé vif ; les autres sont lissés. */
const CORNER_COS = 0.45;
/** Chemin SVG (remplissage pair/impair) : courbes quadratiques entre milieux d'arêtes — plus de facettes —, pointes préservées. */
export const inkPath = (contours: readonly (readonly Vec[])[]): string => contours.map((c) => {
  const f = (p: Vec): string => `${+p.x.toFixed(2)} ${+p.y.toFixed(2)}`; const mid = (a: Vec, b: Vec): Vec => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  let d = `M${f(mid(c[c.length - 1]!, c[0]!))}`;
  c.forEach((p, i) => {
    const a = c[(i + c.length - 1) % c.length]!, b = c[(i + 1) % c.length]!;
    const ux = p.x - a.x, uy = p.y - a.y, vx = b.x - p.x, vy = b.y - p.y; const cos = (ux * vx + uy * vy) / (Math.hypot(ux, uy) * Math.hypot(vx, vy) || 1);
    d += cos < CORNER_COS ? `L${f(p)}L${f(mid(p, b))}` : `Q${f(p)} ${f(mid(p, b))}`;
  });
  return `${d}Z`;
}).join('');
