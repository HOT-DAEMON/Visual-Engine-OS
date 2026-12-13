import type { RibbonProfile } from '../ribbon';
import { crossings, lerp, type P2 } from '../puff/kit';
import { at, slice } from '../hime/clump';
import { buildSleek, type SleekBuild } from '../sleek/build';
import { sleekProfileOf } from '../sleek/profile';
import { toUV } from '../sleek/outline';
import { BOB_LIMITS } from './limits';
import { bobToSleek, type BobSpec } from './spec';

/**
 * PROFIL DE LA FAMILLE « CARRÉ » (passe 31) : celui de `sleek` (calotte, frange, rideaux, matière, 4 couches de vérification) avec les limites de profil propres au carré (`limits.ts`) + une MASSE DE NUQUE portée par `jawBacking`.
 * Un carré enveloppe la tête jusqu'au menton : sans masse derrière le cou on voit le fond entre le cou et les panneaux latéraux (premier rendu de la passe 31 : « deux panneaux accrochés aux tempes »).
 * ERREUR DOCUMENTÉE : une première version l'ajoutait aux masses pleines (`solids`) ; elles sont peintes PAR-DESSUS le visage (rendu : visage entièrement noir). `jawBacking` est le seul fond que l'hôte peint avec la tête du moteur DÉCOUPÉE.
 * STATUT : la nuque est INCONNUE (aucune vue arrière) ; son ourlet est DÉDUIT (ourlet latéral le plus haut − 0,03 H : la nuque est plus courte que les côtés dans un carré, jamais plus longue).
 */
/** Contour de la nuque en (s, t) : SUIT l'enveloppe extérieure réelle des rideaux, rangée par rangée, rentrée de 0,035 H (ce sont les mèches qui dessinent la silhouette ; une largeur fixe dépassait des panneaux aux angles hauts : constaté au rendu) ; bas en arc convexe de 0,025 H (ourlet − 0,03 + 0,025 : jamais sous l’ourlet latéral le plus court ; une flèche de 0,045 H dépassait de 0,015 H : défaut trouvé par `verifyBob`). */
export function napeRing(B: SleekBuild): P2[] {
  const S = B.S; const hem = Math.min(...B.curt.filter((c) => c.k === 0).map((c) => (at(c.clump, 1) as P2)[1])) - 0.03; const t0 = S.jawT - 0.06; const N = 10; const cap = S.rD + 0.025 + (S.sideFlare ?? 0) - 0.02;
  const polys = B.curt.map((c) => ({ sg: c.sg, ring: slice(c.clump, 0, 1, 1, 0, 0) }));
  const ext = (sg: 1 | -1, t: number): number => { let m = 0; for (const q of polys) if (q.sg === sg) for (const x of crossings(q.ring, t)) m = Math.max(m, Math.abs(x)); return m > 0 ? Math.min(cap, m - 0.035) : cap * 0.9; };
  const L: P2[] = []; const R: P2[] = []; for (let i = 0; i <= N; i++) { const t = lerp(t0, hem, i / N); L.push([-ext(-1, t), t]); R.push([ext(1, t), t]); }
  const out: P2[] = [...L]; const xl = (L[N] as P2)[0]; const xr = (R[N] as P2)[0]; const M = 12;
  for (let i = 1; i < M; i++) { const a = i / M; out.push([lerp(xl, xr, a), hem + 0.025 * Math.sin(Math.PI * a)]); }
  return [...out, ...R.reverse()];
}
export const napeBackingOf = (B: SleekBuild): (readonly [number, number])[] => napeRing(B).map((p) => toUV(p[0], p[1]));
export const bobProfileOf = (B: SleekBuild): RibbonProfile => sleekProfileOf(B, BOB_LIMITS);
export const bobProfile = (Bs: BobSpec): RibbonProfile => bobProfileOf(buildSleek(bobToSleek(Bs)));
