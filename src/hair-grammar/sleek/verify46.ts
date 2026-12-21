import type { P2 } from '../puff/kit';
import { napeRing } from '../bob/profile';
import { napeStyle, type NapeStyle } from './nape46';
import type { SleekBuild } from './build';
import type { SleekIssue } from './verify';
import type { SleekSpec } from './spec';

/**
 * COUCHE DE VÉRIFICATION DE LA PASSE 46 (ourlet de nuque en grands lobes), branchée par `verifySleek`. N'agit QUE si `S.nape46` ET que la nuque est en mèches (`S.wavy || S.finish` : sinon `napeRing` ne lit pas `nape46`).
 * Mesure la SORTIE — la polyligne du bas de l'anneau de nuque telle que `napeRing` la construit —, jamais la spécification.
 *  — GÉOMÉTRIE : tous les points sont finis ; aucune falaise (saut vertical entre deux échantillons voisins ≤ `N46.maxStep` : un bord qui se lit comme un cran, pas comme une courbe) ; l'ourlet rejoint les panneaux aux deux bouts sans marche (`N46.joinTol`).
 *  — ANATOMIE : la nuque ne descend jamais sous l'ourlet lisse des côtés (`N46.below`) : des cheveux de derrière la tête ne dépassent pas la longueur des mèches de devant (invariant du carré, vérifié aussi par `verifyBob` sur le point le plus bas).
 *  — STYLE : (1) au moins `N46.minTips` pointes lisibles (05 : « quelques grandes extrémités » ; un ourlet sans relief est un aplat) ; (2) pas de scie : périodicité ≤ `N46.periodicity` ; (3) aucune dent étroite : écart minimal entre pointes ≥ `N46.minGap` de la nuque (borne = minimum de CONSTRUCTION, ≈ 0,05 : (1 − 0,72)·wMin + 0,28·wMin, moins une tolérance ; garde-fou du générateur, pas un critère perceptuel) ; (4) pas plus de `N46.sharp` de pointes aiguës.
 * Bornes : (1) : mesurée (4 graines sur 400 n'ont que 2 pointes lisibles) ; (2) : 0,97 > maximum observé 0,94 sur 400 graines, donc SANS effet sur le générateur : elle ne sert qu'à refuser un ourlet qui redeviendrait une scie (testé sur une scie synthétique) ; (3) et (4) = gardes-fous de non-régression, DÉDUITS. AUCUNE n'est mesurée sur une référence : aucune des 60 images ne montre la nuque.
 */
export const N46 = { maxStep: 0.06, joinTol: 0.006, below: 0.003, minTips: 2, periodicity: 0.97, minGap: 0.045, sharp: 0.5 } as const;
const BORDER = 11;   // points de rives gauche / droite de `napeRing` (N + 1) : le bas de l'ourlet est ce qui reste entre les deux
export interface Nape46Metrics extends NapeStyle { readonly maxStep: number; readonly join: number; readonly below: number; readonly finite: boolean; readonly samples: number }

/** Profil du bas de l'anneau : y de chaque échantillon moins l'arc `0,025·sin(πa)` de `napeRing` (ce qui reste = niveau de l'ourlet + décalage de lobes), `a` = rang normalisé. */
export function napeBottom(ring: readonly P2[]): number[] {
  const bot = ring.slice(BORDER, ring.length - BORDER); const n = bot.length;
  return bot.map((p, i) => p[1] - 0.025 * Math.sin(Math.PI * ((i + 1) / (n + 1))));
}
export function nape46Metrics(B: SleekBuild): Nape46Metrics {
  const ring = napeRing(B); const f = napeBottom(ring); const n = f.length; const finite = ring.every((p) => Number.isFinite(p[0]) && Number.isFinite(p[1]));
  const fn = (a: number): number => { const x = Math.min(n - 1, Math.max(0, a * (n - 1))); const i = Math.min(n - 2, Math.floor(x)); return (f[i] as number) + ((f[i + 1] as number) - (f[i] as number)) * (x - i); };
  let step = 0; for (let i = 1; i < n; i++) step = Math.max(step, Math.abs((f[i] as number) - (f[i - 1] as number)));
  const ends = ((f[0] as number) + (f[n - 1] as number)) / 2;
  return { ...napeStyle(fn), maxStep: step, join: Math.abs((f[0] as number) - (f[n - 1] as number)), below: Math.max(...f) - ends, finite, samples: n };
}

export function verifyPass46(S: SleekSpec, B: SleekBuild): SleekIssue[] {
  const out: SleekIssue[] = []; if (!S.nape46 || !(S.wavy || S.finish)) return out; const add = (layer: SleekIssue['layer'], detail: string): void => { out.push({ layer, detail }); };
  const m = nape46Metrics(B); const K = N46;
  if (!m.finite) { add('geometry', 'point non fini dans l\'ourlet de nuque'); return out; }
  if (m.maxStep > K.maxStep) add('geometry', `ourlet de nuque : saut de ${m.maxStep.toFixed(3)} H entre deux échantillons (> ${K.maxStep}) : un cran, pas une courbe`);
  if (m.join > K.joinTol) add('geometry', `ourlet de nuque qui ne rejoint pas les panneaux : écart ${m.join.toFixed(4)} H entre ses deux bouts (> ${K.joinTol})`);
  if (m.below > K.below) add('anatomy', `ourlet de nuque ${m.below.toFixed(4)} H sous le niveau des panneaux (> ${K.below}) : des cheveux de derrière dépassent ceux de devant`);
  if (m.n < K.minTips) add('style', `ourlet de nuque : ${m.n} pointe(s) lisible(s) (au moins ${K.minTips}) : un aplat, pas « quelques grandes extrémités » (réf. 05)`);
  if (m.periodicity > K.periodicity) add('style', `ourlet de nuque en scie : périodicité ${m.periodicity.toFixed(2)} (> ${K.periodicity}) : le même motif répété`);
  if (m.n >= 2 && m.minGap < K.minGap) add('style', `deux pointes de nuque à ${m.minGap.toFixed(3)} de la nuque l'une de l'autre (< ${K.minGap}) : une dent`);
  if (m.sharp > K.sharp) add('style', `${(100 * m.sharp).toFixed(0)} % de pointes de nuque aiguës (> ${100 * K.sharp} %) : des dents, pas des bouts`);
  return out;
}
