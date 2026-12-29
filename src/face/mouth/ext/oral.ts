import { mulberry32 } from '../../../core/prng';
import type { Vec } from '../../../geometry/eye/primitives';
import type { FaceParams } from '../../../schema';
import type { FaceLandmarks } from '../../landmarks';
import { inPoly, type Poly } from '../../poly';
import type { MouthGeo } from '../types';
import type { Bulb, OralGeo } from './types';
import { tongueOutGeometry, tongueReach } from './oral-plus';
import { resolveVis } from './visibility';

const clamp = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x));
function yAt(line: readonly Vec[], x: number): number {
  if (x <= (line[0] as Vec).x) return (line[0] as Vec).y;
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1] as Vec, b = line[i] as Vec;
    if (x <= b.x) return a.y + ((b.y - a.y) * (x - a.x)) / Math.max(1e-9, b.x - a.x);
  }
  return (line[line.length - 1] as Vec).y;
}
/** Ramène chaque sommet à l'intérieur de `cavity` en le rapprochant de l'ancre (dichotomie) : la langue ne peut pas sortir de la cavité, par construction. */
export function clampInside(poly: readonly Vec[], cavity: Poly, anchor: Vec): Vec[] {
  return poly.map((q) => {
    if (inPoly(cavity, q.x, q.y)) return q;
    let lo = 0, hi = 1;
    for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2; inPoly(cavity, anchor.x + (q.x - anchor.x) * m, anchor.y + (q.y - anchor.y) * m) ? (lo = m) : (hi = m); }
    return { x: anchor.x + (q.x - anchor.x) * lo, y: anchor.y + (q.y - anchor.y) * lo };
  });
}

/**
 * Cavité orale (T3) : langue décomposée et palais, dans la cavité de `mouthGeometry`. La visibilité de la langue garde la loi HISTORIQUE (`mouth.tongue` ×
 * ouverture) : une seule source. Profil en v (0 = racine sur le plancher, 1 = pointe) : largeur `(1 − v^k)^s` (k, s dépendent de la forme de la pointe),
 * décalage de torsion en v², courbure latérale (« cuvette ») en sin(πv), sillon médian et bords latéraux suivent la même ligne centrale.
 */
export function oralGeometry(p: FaceParams, lm: FaceLandmarks, base: MouthGeo): OralGeo | null {
  const O = p.mouth.oral;
  if (O.mode !== 'anatomical' || !base.cavity.length) return null;
  const N = base.closure.length, hm = base.halfWidth, U = lm.W / 300, gap = base.gapPx;
  const upperEdge = base.cavity.slice(0, N), lowerEdge = base.cavity.slice(N).reverse();
  const T = O.tongue;
  const tv = p.mouth.tongue * clamp(gap / (0.05 * lm.H) - 0.3, 0, 1);
  const tVis = resolveVis(O.vis.tongue);
  let tongue: OralGeo['tongue'] = null;
  const out = tongueOutGeometry(p, lm, base);
  if (tVis.present && tv > 0.05 && !out) {
    const s = clamp(0.45 + 0.55 * tv, 0, 1), xc = T.twist * 0.18 * hm;
    const W = hm * (0.2 + 0.3 * T.bodyWidth) * s;
    const y0 = yAt(lowerEdge, xc) + 0.3 * U;
    const reach = tongueReach(T.position, upperEdge, O.palate.depth, xc, y0, gap);
    const Ht = (reach ? reach.height : gap * (0.28 + 0.42 * T.thickness + 0.4 * T.lift) * s) * (1 - 0.45 * T.back);   // dos levé : la pointe reste basse
    const k = 3 - 2 * ((T.tip + 1) / 2), sExp = 0.5 + 0.5 * ((T.tip + 1) / 2), M = 14;
    const hw = (v: number): number => W * Math.max(0, 1 - v ** k) ** sExp;
    const cx = (v: number): number => xc + T.twist * W * 0.4 * v * v + T.curl * W * 0.25 * Math.sin(Math.PI * v);
    const cy = (v: number): number => y0 - Ht * v ** 0.85 - (reach ? reach.arch * Ht * Math.sin(Math.PI * v) : 0);
    const vs = Array.from({ length: M + 1 }, (_, i) => i / M);
    const anchor = { x: xc, y: (yAt(upperEdge, xc) + yAt(lowerEdge, xc)) / 2 };
    const rawBody = [...vs.map((v) => ({ x: cx(v) - hw(v), y: cy(v) })), ...[...vs].reverse().map((v) => ({ x: cx(v) + hw(v), y: cy(v) }))];
    const body = clampInside(rawBody, base.cavity, anchor);
    const line = (f: number, a: number, b: number): Vec[] => vs.filter((v) => v >= a && v <= b).map((v) => ({ x: cx(v) + f * hw(v), y: cy(v) }));
    const rnd = mulberry32(0x5e1f ^ Math.round(W * 100));
    const dots: Bulb[] = [];
    for (let n = 0, tries = 0; n < Math.round(T.papillae * 28) && tries < 400; tries++) {
      const v = 0.12 + 0.75 * rnd(), f = (rnd() * 2 - 1) * 0.8;
      const q = { x: cx(v) + f * hw(v), y: cy(v) };
      if (inPoly(body, q.x, q.y)) { dots.push({ c: q, rx: (0.45 + 0.5 * rnd()) * U, ry: (0.35 + 0.4 * rnd()) * U, rotDeg: 0 }); n++; }
    }
    // Dos de la langue relevé au fond (/k/ /g/) : un dôme large, derrière la pointe, borné par la cavité.
    const dorsum = T.back > 0.02 ? clampInside(Array.from({ length: 21 }, (_, i) => { const a = Math.PI * (i / 20); return { x: xc - W * 1.22 * Math.cos(a), y: y0 - gap * 0.82 * T.back * Math.sin(a) ** 0.55 }; }), base.cavity, anchor) : null;
    tongue = { dorsum, contact: reach ? reach.contact : null, body, groove: line(0, 0.06, 0.84), borderLeft: line(-0.86, 0.05, 0.9), borderRight: line(0.86, 0.05, 0.9), tip: body[M] as Vec, papillae: dots, shadow: { c: { x: xc, y: y0 - 0.12 * Ht }, rx: W * 1.05, ry: Math.max(0.6 * U, Ht * 0.22), rotDeg: 0 } };
  }
  let palate: OralGeo['palate'] = null;
  const pVis = resolveVis(O.vis.palate);
  if (pVis.present && gap > 0.04 * lm.H) {
    const P = O.palate;
    const idx = Array.from({ length: N }, (_, i) => i).filter((i) => Math.abs((2 * i) / (N - 1) - 1) < 0.86);
    const top = idx.map((i) => upperEdge[i] as Vec);
    const bot = idx.map((i) => { const u = (2 * i) / (N - 1) - 1; return { x: (upperEdge[i] as Vec).x, y: (upperEdge[i] as Vec).y + (0.18 + 0.35 * P.depth) * gap * Math.max(0, 1 - u * u) ** 0.6 }; });
    const nR = Math.round(2 + 4 * P.rugae);
    const rugae = P.rugae > 0.05 ? Array.from({ length: nR }, (_, r) => { const f = (r + 1) / (nR + 1); return [-1, -0.5, 0, 0.5, 1].map((t) => ({ x: t * 0.34 * hm, y: yAt(top, t * 0.34 * hm) + (0.05 + 0.2 * f) * gap * (1 + 0.35 * (1 - t * t)) })); }) : [];
    const uvula: Bulb | null = P.softPalate > 0.1 && gap > 0.09 * lm.H ? { c: { x: 0, y: yAt(top, 0) + (0.24 + 0.2 * P.softPalate) * gap }, rx: 0.035 * hm, ry: 0.1 * gap, rotDeg: 0 } : null;
    palate = { poly: [...top, ...[...bot].reverse()], rugae, uvula };
  }
  return tongue || palate || out ? { tongue, palate, out } : null;
}
