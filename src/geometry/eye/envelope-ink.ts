import { TRACED_INK } from './envelope-ink.data';
import { TRACED_SHAPES, type TracedFamily } from './opening-families';
import { cubicAt, type Vec } from './primitives';
import type { OpeningGeometry } from './opening';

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

/** Coupe un contour par la droite des canthi (Sutherland–Hodgman) ; `side` = +1 garde le haut, −1 le bas. */
function clipChord(c: readonly Vec[], g: OpeningGeometry, side: 1 | -1): Vec[] {
  const dx = g.po.x - g.pi.x, dy = g.po.y - g.pi.y; const s = Math.sign(dx) || 1;
  const v = (p: Vec): number => -side * s * ((p.y - g.pi.y) * dx - (p.x - g.pi.x) * dy);   // > 0 : du côté gardé
  const out: Vec[] = [];
  for (let i = 0; i < c.length; i++) {
    const a = c[i]!, b = c[(i + 1) % c.length]!; const va = v(a), vb = v(b);
    if (va >= 0) out.push(a);
    if ((va >= 0) !== (vb >= 0)) { const k = va / (va - vb); out.push({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }); }
  }
  return out;
}

export function tracedInk(mix: InkMix | null, g: OpeningGeometry): Vec[][] | null {
  if (!mix) return null;
  const out: Vec[][] = [];
  const take = (f: TracedFamily | 'none', want: 'upper' | 'lower' | 'crease'): void => {
    if (f === 'none') return;
    const roles = inkParts(f);
    warpedInk(f, g).forEach((c, i) => {
      const r = roles[i]!;
      if (r === want) out.push(c);
      else if (r === 'both' && want !== 'crease') { const half = clipChord(c, g, want === 'upper' ? 1 : -1); if (half.length > 2) out.push(half); }
    });
  };
  take(mix.upper, 'upper'); take(mix.lower, 'lower'); take(mix.crease, 'crease');
  return out;
}

/** Chemin SVG (remplissage pair/impair : les trous du relevé restent ouverts). */
export const inkPath = (contours: readonly (readonly Vec[])[]): string => contours.map((c) => `M${c.map((p) => `${+p.x.toFixed(2)} ${+p.y.toFixed(2)}`).join('L')}Z`).join('');
