import type { RibbonProfile } from '../ribbon';
import { AXIS_U, CROWN_V } from '../puff/puff';
import { fitCurve } from '../strand/band';
import { ringT } from './look';
import type { SleekSpec } from './spec';

/**
 * CONTINUITÉ DU REFLET DE CALOTTE (passe 32) : descripteur MESURÉ sur la sortie peinte (les polygones `*-hl` des mèches de couronne et de frange), jamais sur la spécification.
 * Deux premières versions ÉCARTÉES, mesurées et documentées : (1) « part de l'arc couverte, nombre de tronçons » — projetées sur l'abscisse, les pastilles voisines se recouvrent et ressemblent à une bande (legacy 0,66 de couverture, 2 tronçons ;
 * bande 0,73 et 2) ; (2) « lobes d'épaisseur » (maxima séparés par un étranglement) — legacy 3, bande 4 : l'épaisseur sommée sur une fenêtre masque le défaut.
 * Ce que l'œil lit comme « chapelet de pastilles », c'est que chaque mèche pose sa lentille à une hauteur légèrement différente : les morceaux ne sont PAS ALIGNÉS. On mesure donc l'ALIGNEMENT : on ajuste une parabole sur les centres des morceaux (couverts par l'arc ± 0,10 H) et on rapporte l'écart quadratique
 * à l'épaisseur médiane d'un morceau. 0 = tous les centres sur une même courbe ; ≥ 0,5 = les morceaux flottent de plus d'une demi-épaisseur les uns par rapport aux autres.
 */
export interface HlContinuity { readonly pieces: number; readonly coverage: number; readonly alignment: number; readonly medianHeight: number }
const CAP = /^(crown|bang-back|bang)-hl$/;
const median = (a: readonly number[]): number => { const s = [...a].sort((x, y) => x - y); return s.length ? (s[(s.length - 1) >> 1] as number) : 0; };
export function hlContinuity(S: SleekSpec, P: RibbonProfile): HlContinuity {
  const polys = (P.accessories ?? []).filter((a) => CAP.test(a.kind)).map((a) => { const v = a.ring.map((p) => [p[0] - AXIS_U, p[1] - CROWN_V] as const); const xs = v.map((p) => p[0]); const ys = v.map((p) => p[1]); return { cx: (Math.min(...xs) + Math.max(...xs)) / 2, cy: (Math.min(...ys) + Math.max(...ys)) / 2, w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys), x0: Math.min(...xs), x1: Math.max(...xs) }; })
    .filter((q) => Math.abs(q.cx) <= 0.9 * S.rD && Math.abs(q.cy - ringT(S, q.cx)) <= 0.1);
  if (polys.length < 4) return { pieces: polys.length, coverage: 0, alignment: NaN, medianHeight: median(polys.map((q) => q.h)) };
  const fit = fitCurve(polys.map((q) => ({ s: q.cx, t: q.cy, w: 1 })), 2); const h = median(polys.map((q) => q.h));
  const res = fit ? Math.sqrt(polys.reduce((a, q) => a + (q.cy - fit(q.cx)) ** 2, 0) / polys.length) : NaN;
  const N = 240; const s0 = -0.9 * S.rD; const s1 = 0.9 * S.rD; let c = 0; for (let i = 0; i <= N; i++) { const s = s0 + ((s1 - s0) * i) / N; if (polys.some((q) => s >= q.x0 && s <= q.x1)) c++; }
  return { pieces: polys.length, coverage: c / (N + 1), alignment: res / Math.max(h, 1e-6), medianHeight: h };
}
