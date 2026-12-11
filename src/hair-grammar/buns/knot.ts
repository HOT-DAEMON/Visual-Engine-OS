import { prng } from '../vec';
import { clamp, lerp, type P2 } from '../puff/kit';

/**
 * TOUFFES IRRÉGULIÈRES ET BOBINAGE EN NŒUD (passe 28, docs/HAIR-BUN-KNOT.md). Mesuré sur 04, 15, 47 (`scripts/hair-grammar/measure-bun-shape.py`) : la SILHOUETTE du chignon noué de 15 n'est que peu plus irrégulière que celle des chignons lisses (creux de convexité 0,07-0,10 r contre 0,06 r de bruit de segmentation ; solidité 0,94-0,95 contre 0,96) ;
 * ce qui fait le « nœud » est donc surtout INTÉRIEUR (mèches qui s'enroulent autour de 2-3 lobes et se croisent). Deux effets, tous deux paramétrés :
 *  - `lobes` (0 = disque lisse ; 2-3 = touffes) et `lobeAmp` (profondeur des creux entre touffes, en r ; plage 0,05-0,11 r = les creux observés) : le sommet de chaque touffe reste SUR le disque ajusté (le rayon mesuré reste vrai), les creux le creusent vers l'intérieur ;
 *  - le bobinage : chaque touffe est enroulée par de petites spirales à son propre centre + des cordes qui passent d'une touffe à l'autre (lu à l'œil sur 15 : état DÉDUIT, la mesure ne sépare que la silhouette).
 * Provisoire : UN seul chignon noué observé (15 gauche : 3 touffes ; 15 droit : 2).
 */
export const LOBE_AMP: readonly [number, number] = [0.05, 0.11];
export const LOBE_COUNTS: readonly number[] = [2, 3];
/** Bornes des touffes le long de l'arc (fractions 0 → 1, n+1 valeurs) : largeurs inégales (0,7 → 1,3 fois la moyenne). */
export function lobeEdges(n: number, seed: number): number[] {
  if (n < 2) return [0, 1]; const g = prng(seed * 211 + 5); const w = Array.from({ length: n }, () => lerp(0.7, 1.3, g())); const tot = w.reduce((a, b) => a + b, 0); let acc = 0; return [0, ...w.map((x) => (acc += x / tot))];
}
/** Multiplicateur de rayon à la fraction `f` de l'arc libre : 1 au sommet d'une touffe, 1 − `amp` au creux entre deux touffes ; 1 aux deux bouts de l'arc (la jonction reste exacte). */
export function lobeScale(f: number, edges: readonly number[], amp: number): number {
  if (edges.length < 3 || amp <= 0) return 1; let j = 0; while (j < edges.length - 2 && f > (edges[j + 1] as number)) j++;
  const u = clamp((f - (edges[j] as number)) / ((edges[j + 1] as number) - (edges[j] as number)), 0, 1); const bump = Math.sin(Math.PI * u) ** 0.55; const env = Math.min(1, f / 0.08, (1 - f) / 0.08);
  return 1 + amp * (bump - 1) * clamp(env, 0, 1);
}
export interface KnotPath { readonly pts: readonly (readonly [number, number, number])[]; readonly gray: readonly number[] }
/** Spirales de touffe + cordes de liaison, repère (s, t) de la tête (`sg` : côté). `aStart`, `aJoin` : arc libre du chignon (radians, y vers le bas). */
export function knotPaths(c: number, r: number, cy: number, sg: 1 | -1, aStart: number, aJoin: number, edges: readonly number[], seed: number): KnotPath[] {
  const g = prng(seed * 29 + (sg > 0 ? 2 : 6)); const out: KnotPath[] = []; const n = edges.length - 1; const dir: 1 | -1 = sg > 0 ? 1 : -1;
  const at = (a: number, rho: number): P2 => [c + rho * Math.cos(a), cy + rho * Math.sin(a)]; const mid = (j: number): number => lerp(aStart, aJoin, ((edges[j] as number) + (edges[j + 1] as number)) / 2);
  for (let j = 0; j < n; j++) {
    const aj = mid(j); const half = Math.abs(aJoin - aStart) * ((edges[j + 1] as number) - (edges[j] as number)) / 2; const rl = clamp(half * r * 0.95, 0.22 * r, 0.5 * r); const L = at(aj, r - rl);
    for (let k = 0; k < 6; k++) { const th0 = g() * 6.28 + k * 1.05; const pts: [number, number, number][] = []; const gr: number[] = [];
      for (let i = 0; i <= 20; i++) { const f = i / 20; const rho = rl * (0.18 + 0.82 * f ** 0.9); const th = th0 + dir * 1.15 * 2 * Math.PI * f; pts.push([sg * (L[0] + rho * Math.cos(th)), L[1] + rho * Math.sin(th), Math.min(0.026, 0.011 + 0.01 * Math.sin(Math.PI * Math.min(1, f * 1.1)))]); gr.push(lerp(58, 150, f) + 20 * (1 - 2 * clamp((L[1] + rho * Math.sin(th) - (cy - r)) / (2 * r), 0, 1))); }
      out.push({ pts, gray: gr }); }
  }
  for (let j = 0; j < n - 1; j++) for (const k of [0, 1, 2]) {   // cordes : d'une touffe à la voisine, par le cœur du chignon
    const o = (k - 1) * 0.12; const a = at(mid(j) + o, 0.9 * r); const b = at(mid(j + 1) - o, 0.9 * r); const ctl = at((mid(j) + mid(j + 1)) / 2, (0.12 + 0.1 * k) * r); const pts: [number, number, number][] = []; const gr: number[] = [];
    for (let i = 0; i <= 16; i++) { const f = i / 16; const q: P2 = [(1 - f) ** 2 * a[0] + 2 * f * (1 - f) * ctl[0] + f * f * b[0], (1 - f) ** 2 * a[1] + 2 * f * (1 - f) * ctl[1] + f * f * b[1]]; pts.push([sg * q[0], q[1], 0.014 + 0.008 * Math.sin(Math.PI * f)]); gr.push(lerp(70, 135, Math.abs(0.5 - f) * 2)); }
    out.push({ pts, gray: gr });
  }
  return out;
}
