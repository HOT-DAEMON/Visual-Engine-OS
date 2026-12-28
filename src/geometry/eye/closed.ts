import { cubicAt, cubicDeriv, norm, type Vec } from './primitives';
import { lowerFrame, upperFrame, type Frame, type OpeningGeometry } from './opening';
import { eyeLashSet, type Lash } from './lashes';
import { linerGeometry } from './liner';
import { inkMixOf, tracedInk, tracedRims } from './envelope-ink';
import { inkModOf } from './ink-deform';
import type { EyeSpec } from '../../schema';

/**
 * ŒIL FERMÉ (passe 53, `lids.closed`). La ligne de rencontre des paupières est DÉDUITE de l'ouverture :
 *  - `rest`  : la paupière haute fait presque tout le trajet → courbe de la paupière basse, adoucie ;
 *  - `smile` : la joue remonte, l'arc se retourne (∩, réfs 42c / 45) → courbe haute, aplatie ;
 *  - `tight` : paupières serrées → ligne presque droite entre les canthi, légèrement basse.
 * Le dessin de l'œil (cils, liner, aile, encre tracée) n'est PAS remplacé : il est TRANSPORTÉ sur cette ligne, dans le repère local du bord. Un point situé à
 * `v` au-dessus de la paupière haute se retrouve à `v` SOUS la ligne fermée : les cils retombent en gardant leur forme, leurs mèches et leurs pointes.
 * SOURCE UNIQUE du rendu de face, de la vérification et des têtes en rotation.
 */
export type ClosedMood = 'rest' | 'smile' | 'tight';
export const CLOSED_SHAPE: Record<ClosedMood, { readonly from: 'upper' | 'lower'; readonly k: number }> = {
  rest: { from: 'lower', k: 0.62 },
  smile: { from: 'upper', k: 0.5 },
  tight: { from: 'lower', k: 0.16 },
};
export const CLOSED53 = {
  /** Raccourci des cils vus de face, une fois retombés. */
  hang: 0.92,
  /** Part conservée de la saillie de la marge basse, cachée sous la haute. */
  under: 0.12,
  /** Part conservée de ce qui descendait déjà sous le bord. */
  below: 0.45,
  /** Longueur minimale du plus long cil (fraction de la hauteur) : tout le jeu est agrandi d'un même facteur, la forme est conservée. */
  lashMin: 0.2,
  /** Les cils du bas, coincés sous la paupière haute, ne dépassent qu'en partie. */
  lowerScale: 0.7,
} as const;

export interface ClosedCurve { readonly p0: Vec; readonly c1: Vec; readonly c2: Vec; readonly p3: Vec }

/** Cubique de fermeture, du canthus interne (t = 0) à l'externe (t = 1). */
export function closedCurve(g: OpeningGeometry, mood: ClosedMood): ClosedCurve {
  const s = CLOSED_SHAPE[mood];
  const chord = (t: number): Vec => ({ x: g.pi.x + (g.po.x - g.pi.x) * t, y: g.pi.y + (g.po.y - g.pi.y) * t });
  const [a, b] = s.from === 'upper' ? [g.u1, g.u2] : [g.l2, g.l1];
  const pull = (c: Vec, t: number): Vec => { const h = chord(t); return { x: c.x, y: h.y + (c.y - h.y) * s.k }; };
  return { p0: g.pi, c1: pull(a, 1 / 3), c2: pull(b, 2 / 3), p3: g.po };
}

/** Repère de la ligne fermée ; la normale pointe vers le BAS : ce qui sortait de la paupière descend. */
export function closedFrame(c: ClosedCurve, t: number): Frame {
  const pos = cubicAt(c.p0, c.c1, c.c2, c.p3, t);
  const T = norm(cubicDeriv(c.p0, c.c1, c.c2, c.p3, t));
  const n = { x: -T.y, y: T.x };
  return { pos, T, N: n.y >= 0 ? n : { x: -n.x, y: -n.y } };
}

export const closedPolyline = (c: ClosedCurve, n = 24): Vec[] => Array.from({ length: n + 1 }, (_, i) => cubicAt(c.p0, c.c1, c.c2, c.p3, i / n));

const SAMPLES = 120;
type At = { readonly f: Frame; readonly t: number };
const nearest = (list: readonly At[], p: Vec): At => {
  let best = list[0]!, d = Infinity;
  for (const s of list) { const q = (s.f.pos.x - p.x) ** 2 + (s.f.pos.y - p.y) ** 2; if (q < d) { d = q; best = s; } }
  return best;
};
/** Axe des canthi (interne → externe) et sa perpendiculaire vers le BAS. */
const chordAxes = (g: OpeningGeometry): { c: Vec; n: Vec } => {
  const c = norm({ x: g.po.x - g.pi.x, y: g.po.y - g.pi.y }), n = { x: -c.y, y: c.x };
  return { c, n: n.y >= 0 ? n : { x: -n.x, y: -n.y } };
};
/**
 * MIROIR de la paupière : un point à `u` le long de l'axe des canthi et à `v` au-dessus du point du bord (`from`) est reposé à `u` et `v` SOUS le point correspondant de la
 * ligne fermée (`to`). C'est une isométrie locale : chaque pointe garde sa forme, et une aile qui montait œil ouvert descend œil fermé. Ce qui était DÉJÀ sous le bord
 * (cils du bas, pointes du coin externe) reste dessous, tassé : rien ne remonte au-dessus de la ligne fermée.
 */
const carry = (axes: { c: Vec; n: Vec }, from: Vec, to: Vec, p: Vec, k: number): Vec => {
  const dx = p.x - from.x, dy = p.y - from.y;
  const u = dx * axes.c.x + dy * axes.c.y, up = -(dx * axes.n.x + dy * axes.n.y), v = up > 0 ? up * k : -up * CLOSED53.below;
  return { x: to.x + axes.c.x * u + axes.n.x * v, y: to.y + axes.c.y * u + axes.n.y * v };
};
/** Ajoute des sommets sur les longues arêtes (les sommets d'origine, donc les pointes, sont conservés). */
const densify = (poly: readonly Vec[], step: number): Vec[] => poly.flatMap((a, i) => {
  const b = poly[(i + 1) % poly.length]!, n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / step));
  return Array.from({ length: n }, (_, k) => ({ x: a.x + ((b.x - a.x) * k) / n, y: a.y + ((b.y - a.y) * k) / n }));
});

export interface ClosedParts {
  readonly curve: ClosedCurve;
  /** Encre tracée (familles de forme relevées) : contours transportés (remplissage pair/impair) ; vide pour un œil procédural. */
  readonly traced: Vec[][];
  /** Ruban de paupière haute d'une famille tracée, peint à part (le mêler à l'encre en pair/impair la trouait). */
  readonly rim: Vec[] | null;
  readonly liner: Vec[] | null;
  readonly wing: Vec[] | null;
  readonly upper: Lash[];
  readonly lower: Lash[];
}

/** Tout ce qui, dans le dessin ouvert, appartient aux paupières, posé sur la ligne fermée. */
export function closedParts(eye: EyeSpec, g: OpeningGeometry, mood: ClosedMood): ClosedParts {
  const curve = closedCurve(g, mood);
  const up: At[] = Array.from({ length: SAMPLES + 1 }, (_, i) => ({ f: upperFrame(g, i / SAMPLES), t: i / SAMPLES }));
  const low: At[] = Array.from({ length: SAMPLES + 1 }, (_, i) => ({ f: lowerFrame(g, i / SAMPLES), t: i / SAMPLES }));
  const th = eye.lids.thickness * eye.shape.height;
  const axes = chordAxes(g);
  // Un sommet suit la paupière HAUTE, sauf s'il est nettement collé au bord bas (coins reliés des contours à cheval) : la marge basse passe sous la haute et s'écrase sur la ligne.
  const d2 = (a: At, p: Vec): number => (a.f.pos.x - p.x) ** 2 + (a.f.pos.y - p.y) ** 2;
  const point = (p: Vec): Vec => {
    const u = nearest(up, p), l = nearest(low, p), under = d2(l, p) < 0.3 * d2(u, p);
    const a = under ? l : u;
    return carry(axes, a.f.pos, closedFrame(curve, a.t).pos, p, under ? CLOSED53.under : CLOSED53.hang);
  };
  const poly = (c: readonly Vec[]): Vec[] => densify(c, g.w / 64).map(point);

  const mix = inkMixOf(eye.shape);
  let traced: Vec[][] = [];
  let rim: Vec[] | null = null;
  if (mix) {
    // Ni pli (dessiné à part) ni encre du bas (ses cils passent sous la paupière haute).
    const lid = { ...mix, lower: 'none' as const, crease: 'none' as const }, mod = inkModOf(eye);
    traced = (tracedInk(lid, g, mod) ?? []).map(poly);
    rim = poly(tracedRims(lid, g, mod)!.upper);
  }
  const liner = !mix && eye.lids.liner ? (() => { const l = linerGeometry(g, eye.lids.liner!, th, null); return poly([...l.top, ...l.bottom]); })() : null;
  const wing = !mix && !eye.lids.liner && eye.lids.wing > 0.01 ? (() => {
    const Lw = eye.lids.wing * g.w * 0.26, rise = eye.lids.wing * g.h * 0.24;
    const at = (t: number): Vec => ({ x: g.po.x + g.s * Lw * (1.2 * (1 - t) * t + t * t), y: g.po.y - rise * (0.2 * (1 - t) * t + t * t) });
    const side = (sg: 1 | -1): Vec[] => Array.from({ length: 9 }, (_, i) => { const t = i / 8, p = at(t); return { x: p.x, y: p.y + sg * th * (0.48 - 0.43 * t) }; });
    return poly([...side(-1), ...side(1).reverse()]);
  })() : null;

  // Cils : le MÊME jeu que l'œil ouvert (famille, mèches, flicks, arche, courbure), transporté cil par cil, chacun d'un bloc dans le repère de sa racine.
  const set = eyeLashSet(eye, g, th);
  const longest = Math.max(0, ...set.upper.map((l) => Math.hypot(l.tip.x - l.base.x, l.tip.y - l.base.y)));
  const grow = longest > 0 ? Math.max(1, (CLOSED53.lashMin * g.h) / longest) : 1;
  const move = (list: readonly Lash[], row: readonly At[], scale: number): Lash[] => list.map((l) => {
    const a = nearest(row, l.base), to = closedFrame(curve, a.t);
    const stretch = (p: Vec): Vec => ({ x: l.base.x + (p.x - l.base.x) * scale, y: l.base.y + (p.y - l.base.y) * scale });
    const m = (p: Vec): Vec => carry(axes, a.f.pos, to.pos, stretch(p), CLOSED53.hang);
    return { ...l, base: carry(axes, a.f.pos, to.pos, l.base, CLOSED53.hang), ctrl: m(l.ctrl), tip: m(l.tip), ...(l.ctrl2 ? { ctrl2: m(l.ctrl2) } : {}), baseWidth: l.baseWidth * Math.sqrt(scale) };
  });
  return { curve, traced, rim, liner, wing, upper: move(set.upper, up, grow), lower: move(set.lower, low, CLOSED53.lowerScale) };
}
