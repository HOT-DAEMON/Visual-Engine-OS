import { TH, distOf } from './measure';
import type { Edge, EdgeKind, Pt } from './types';

/**
 * GRAPHE DE RELATIONS TYPÉ (famille D du protocole). Les relations se calculent sur des échantillons de la ligne médiane indexés par une GRILLE SPATIALE (cellule = `CELL` H) : seules les mèches qui partagent
 * une cellule sont comparées (≈ O(n·k) au lieu de O(n²)). Chaque arête dit son état : une proximité mesurée est `observed` ; tout ce qui suppose une structure cachée (même mèche, émergence, ordre de recouvrement) est
 * `deduced` ou `unknown`. L'ORDRE de recouvrement (qui passe devant) n'est jamais lisible dans un dessin à une vue : les croisements l'enregistrent en `unknown`, jamais une profondeur inventée.
 */
export interface RelStrand {
  readonly id: string; readonly pts: readonly Pt[]; readonly width: readonly number[];
  readonly rootEnd: 0 | 1 | null; readonly rootConf: number; readonly region: string; readonly group: string; readonly centroid: Pt; readonly length: number;
}
export const CELL = 0.06;
/** Distance (au-delà du contact des bords) sous laquelle deux mèches sont « voisines ». 0,02 H ≈ une demi-largeur de ruban fin. */
export const NEIGHBOR_GAP = 0.02;
/** Désaccord d'angle maximal (degrés) entre deux traits qui se prolongent pour passer pour la même mèche. */
export const CONTINUITY_ANGLE = 35;

const cellKey = (i: number, j: number): number => (i + 512) * 2048 + (j + 512);

function samples(r: RelStrand): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < r.pts.length - 1; i++) { const a = r.pts[i] as Pt; const b = r.pts[i + 1] as Pt; const n = Math.max(1, Math.ceil(distOf(a, b) / (CELL / 2))); for (let k = 0; k < n; k++) out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]); }
  out.push(r.pts[r.pts.length - 1] as Pt); return out;
}
const halfW = (r: RelStrand): number => (r.width.reduce((s, w) => s + w, 0) / Math.max(1, r.width.length)) / 2;
const dirAt = (pts: readonly Pt[], end: 0 | 1): [number, number] => { const n = pts.length; const a = end === 0 ? pts[0] as Pt : pts[n - 1] as Pt; const b = end === 0 ? pts[Math.min(n - 1, 2)] as Pt : pts[Math.max(0, n - 3)] as Pt; const dx = b[0] - a[0]; const dy = b[1] - a[1]; const m = Math.hypot(dx, dy) || 1; return [dx / m, dy / m]; };
function segCross(a: Pt, b: Pt, c: Pt, d: Pt): boolean { const o = (p: Pt, q: Pt, r: Pt): number => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; }
function minDist(sa: readonly Pt[], sb: readonly Pt[]): number { let m = Infinity; for (const p of sa) for (const q of sb) { const d = distOf(p, q); if (d < m) m = d; } return m; }
function crosses(a: RelStrand, b: RelStrand): boolean { for (let i = 0; i < a.pts.length - 1; i++) for (let j = 0; j < b.pts.length - 1; j++) if (segCross(a.pts[i] as Pt, a.pts[i + 1] as Pt, b.pts[j] as Pt, b.pts[j + 1] as Pt)) return true; return false; }

export interface RelOptions { readonly axisU: number; readonly axisConf: number; readonly rollKnown: boolean }
/** Paires candidates (indices i < j) = mèches dont les échantillons partagent une cellule de la grille (ou une cellule voisine). */
export function candidatePairs(S: readonly RelStrand[]): Map<number, Set<number>> {
  const grid = new Map<number, Set<number>>(); const smp = S.map(samples);
  smp.forEach((pts, i) => { for (const p of pts) { const ci = Math.floor(p[0] / CELL); const cj = Math.floor(p[1] / CELL); for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) { const k = cellKey(ci + di, cj + dj); let s = grid.get(k); if (!s) grid.set(k, (s = new Set())); s.add(i); } } });
  const pairs = new Map<number, Set<number>>();
  for (const s of grid.values()) { const a = [...s]; for (let x = 0; x < a.length; x++) for (let y = x + 1; y < a.length; y++) { const i = Math.min(a[x] as number, a[y] as number); const j = Math.max(a[x] as number, a[y] as number); let t = pairs.get(i); if (!t) pairs.set(i, (t = new Set())); t.add(j); } }
  return pairs;
}

export function buildEdges(S: readonly RelStrand[]): Edge[] {
  const E: Edge[] = []; const smp = S.map(samples); const pairs = candidatePairs(S);
  const push = (kind: EdgeKind, a: string, b: string, directed: boolean, state: Edge['state'], confidence: number, basis: string, attrs?: Edge['attrs']): void => { const [x, y] = directed || a < b ? [a, b] : [b, a]; E.push({ kind, a: x, b: y, directed, state, confidence, basis, ...(attrs ? { attrs } : {}) }); };
  const parentOf = new Map<string, { id: string; d: number; len: number }>();
  const ids = [...pairs.keys()].sort((x, y) => x - y);
  for (const i of ids) for (const j of [...(pairs.get(i) as Set<number>)].sort((x, y) => x - y)) {
    const A = S[i] as RelStrand; const B = S[j] as RelStrand; const d = minDist(smp[i] as Pt[], smp[j] as Pt[]); const gap = d - halfW(A) - halfW(B);
    if (gap > NEIGHBOR_GAP) continue;
    push('neighbor', A.id, B.id, false, 'observed', 1, `distance entre lignes médianes ${d.toFixed(3)} H, jeu entre bords ${Math.max(0, gap).toFixed(3)} H`, { gap: Math.max(0, +gap.toFixed(4)) });
    const x = crosses(A, B);
    if (x) { push('overlap', A.id, B.id, false, 'observed', 1, 'les lignes médianes se croisent dans l\'image'); push('occlusion-order', A.id, B.id, true, 'unknown', 0, 'ordre de recouvrement illisible dans une vue unique (aucune profondeur observée) : jamais deviné'); }
    let bestC: { conf: number; de: number; ang: number } | null = null;   // une seule arête de continuité par paire : le meilleur appariement de bouts
    for (const ea of [0, 1] as const) for (const eb of [0, 1] as const) {
      const pa = A.pts[ea === 0 ? 0 : A.pts.length - 1] as Pt; const pb = B.pts[eb === 0 ? 0 : B.pts.length - 1] as Pt; const de = distOf(pa, pb);
      if (de > Math.max(TH.endpoint, halfW(A), halfW(B)) * 1.5) continue;
      const da = dirAt(A.pts, ea); const db = dirAt(B.pts, eb); const cos = -(da[0] * db[0] + da[1] * db[1]); const ang = (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI;
      if (ang > CONTINUITY_ANGLE) continue;
      const conf = Math.max(0.2, 0.7 * (1 - ang / CONTINUITY_ANGLE)) * (de <= TH.endpoint ? 1 : 0.7);
      if (!bestC || conf > bestC.conf) bestC = { conf, de, ang };
    }
    if (bestC) push('continuity', A.id, B.id, false, 'deduced', bestC.conf, `bouts à ${bestC.de.toFixed(3)} H, désaccord de tangente ${bestC.ang.toFixed(0)}° : prolongement probable (hypothèse : un trait coupé par l'extraction ou le dessin = une même mèche)`, { de: +bestC.de.toFixed(4), angle: +bestC.ang.toFixed(1) });
    // parent direct : la RACINE d'une mèche touche le CORPS (hors des 15 % de chaque bout) d'une mèche plus longue.
    for (const [c, p] of [[A, B], [B, A]] as const) {
      if (c.rootEnd === null || p.length <= c.length) continue; const root = c.pts[c.rootEnd === 0 ? 0 : c.pts.length - 1] as Pt; const ps = p.pts; let best = Infinity; let bi = 0;
      for (let k = 0; k < ps.length; k++) { const dd = distOf(root, ps[k] as Pt); if (dd < best) { best = dd; bi = k; } }
      const t = bi / Math.max(1, ps.length - 1);
      if (best <= halfW(p) + TH.endpoint && t > 0.15 && t < 0.85) { const cur = parentOf.get(c.id); if (!cur || best < cur.d) parentOf.set(c.id, { id: p.id, d: best, len: p.length }); }
    }
  }
  for (const [c, p] of [...parentOf.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1))) { const cs = S.find((s) => s.id === c) as RelStrand; push('parent-direct', p.id, c, true, 'deduced', Math.min(0.5, cs.rootConf * 0.6), `la racine déduite de la mèche touche le corps de la plus longue (${p.d.toFixed(3)} H) — hypothèse : une mèche secondaire émerge d'une mèche principale`, { d: +p.d.toFixed(4) }); }
  return E;
}

/** Relations d'ORDRE dans un groupe (séquence transversale), et entre mèches voisines (médian-latéral, supérieur-inférieur). `axis` = abscisse de l'axe du visage DÉDUIT : ces relations héritent de sa confiance. */
export function buildOrder(S: readonly RelStrand[], neighbors: readonly Edge[], o: RelOptions): Edge[] {
  const E: Edge[] = []; const by = new Map(S.map((s) => [s.id, s]));
  const groups = new Map<string, RelStrand[]>(); for (const s of S) { const l = groups.get(s.group); if (l) l.push(s); else groups.set(s.group, [s]); }
  for (const [gid, list] of [...groups.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
    if (list.length < 2) continue; const ax = list.reduce((a, s) => a + (s.centroid[0] - (list[0] as RelStrand).centroid[0]), 0); const ay = list.reduce((a, s) => a + (s.centroid[1] - (list[0] as RelStrand).centroid[1]), 0);
    // normale du flux : perpendiculaire à l'axe principal des centres
    const th = Math.atan2(ay, ax || 1e-9); const nx = -Math.sin(th); const ny = Math.cos(th);
    const sorted = [...list].sort((a, b) => a.centroid[0] * nx + a.centroid[1] * ny - (b.centroid[0] * nx + b.centroid[1] * ny) || (a.id < b.id ? -1 : 1));
    for (let i = 0; i < sorted.length - 1; i++) E.push({ kind: 'sequence', a: (sorted[i] as RelStrand).id, b: (sorted[i + 1] as RelStrand).id, directed: true, state: 'observed', confidence: 1, basis: `voisines dans l'ordre transversal du groupe ${gid}` });
  }
  const conf = Math.max(0.05, Math.min(o.axisConf, o.rollKnown ? 0.9 : 0.6));
  for (const e of neighbors) {
    if (e.kind !== 'neighbor') continue; const A = by.get(e.a) as RelStrand; const B = by.get(e.b) as RelStrand;
    const da = Math.abs(A.centroid[0] - o.axisU); const db = Math.abs(B.centroid[0] - o.axisU);
    if (Math.abs(da - db) > 0.03) { const [m, l] = da < db ? [A, B] : [B, A]; E.push({ kind: 'medial-lateral', a: m.id, b: l.id, directed: true, state: 'deduced', confidence: conf, basis: `plus proche de l'axe du visage déduit (${Math.min(da, db).toFixed(3)} contre ${Math.max(da, db).toFixed(3)} H) — hypothèse : axe médian déduit de la pose` }); }
    if (Math.abs(A.centroid[1] - B.centroid[1]) > 0.03) { const [s, i] = A.centroid[1] < B.centroid[1] ? [A, B] : [B, A]; E.push({ kind: 'superior-inferior', a: s.id, b: i.id, directed: true, state: 'deduced', confidence: conf, basis: 'plus haut dans l\'image — hypothèse : tête verticale (roulis = 0, non mesuré)' }); }
  }
  return E;
}
