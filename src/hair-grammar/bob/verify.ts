import type { RibbonProfile } from '../ribbon';
import { crossings, type P2 } from '../puff/kit';
import { at, slice } from '../hime/clump';
import { selfCrossings } from '../buns/verify';
import { buildSleek } from '../sleek/build';
import { verifySleek } from '../sleek/verify';
import { BOB_MEASURED } from './refs';
import { BOB_RANGES, bobToSleek, type BobSpec } from './spec';
import { bobProfileOf, napeBandsOf, napeRing } from './profile';

/**
 * COUCHE DE VÉRIFICATION DE LA FAMILLE « CARRÉ » (passe 31). Quatre couches, sur la SORTIE du générateur (mèches construites, anneau de nuque, pièces peintes), jamais sur la spécification seule.
 *  Les trois premières sont celles de `sleek` (`verifySleek` : géométrie des polygones et des mèches, anatomie visage / masse / frange / rideaux hors du visage, style des 4 bandes de ton et des couches de matière) : le carré réutilise sa calotte, sa frange et sa matière.
 *  Propres au carré :
 *   GÉOMÉTRIE : l'anneau de nuque est un polygone simple et fini ;
 *   ANATOMIE  : la nuque est plus COURTE que les côtés (ourlet de nuque ≤ ourlet latéral le plus bas : DÉDUIT, un carré ne dépasse jamais devant) et assez large pour fermer l'espace cou / panneaux (≥ 0,8 H) ; la silhouette n'est pas plus étroite que les joues + deux rideaux (≥ 0,9 H : plancher DÉDUIT) ;
 *   FAMILLE (espace des descripteurs) : on MESURE sur les mèches produites l'ourlet de chaque côté (bas du rideau le plus long), l'asymétrie gauche/droite, la largeur de silhouette, le sens des pointes (< 0 rentrée, > 0 relevée) et le nombre de rideaux, puis on exige la plage de `refs.ts`
 *              élargie des gigues DÉCLARÉES : ± hemAsym / 2 sur l'ourlet de chaque côté, ± 0,5 j de l'amplitude de pointe (j = 0,2) + dispersion de la mèche (± 6° : tirage de `curtainLocks`).
 * Ce qui n'est PAS vérifiable faute de donnée : profondeur latérale, volume arrière, nuque réelle (INCONNUS, docs/HAIR-BOB-FAMILY.md).
 */
export interface BobIssue { readonly layer: 'geometry' | 'anatomy' | 'style' | 'family'; readonly detail: string }
export interface BobDescriptors { readonly hemL: number; readonly hemR: number; readonly asym: number; readonly width: number; readonly tipAngle: readonly number[]; readonly nCurtains: number; readonly napeWidth: number; readonly napeHem: number }
const mean = (a: readonly number[]): number => a.reduce((x, y) => x + y, 0) / (a.length || 1);
const signedArea = (r: readonly P2[]): number => { let a = 0; for (let i = 0, k = r.length - 1; i < r.length; k = i++) a += (r[k] as P2)[0] * (r[i] as P2)[1] - (r[i] as P2)[0] * (r[k] as P2)[1]; return a / 2; };

/** Descripteurs MESURÉS sur les mèches construites (unités H ; angles en degrés depuis la verticale, positif = vers l'extérieur). */
export function bobDescriptors(B: BobSpec): BobDescriptors {
  const S = bobToSleek(B); const K = buildSleek(S); const lowest = (sg: number): number => Math.max(...K.curt.filter((c) => c.sg === sg).map((c) => (at(c.clump, 1) as P2)[1]));
  let wmax = 0; for (const c of K.curt) { const r = slice(c.clump, 0, 1, 1, 0, 0); for (let t = S.jawT - 0.3; t <= 1.4; t += 0.02) for (const x of crossings(r, t)) wmax = Math.max(wmax, Math.abs(x)); }
  const tip = K.curt.map((c) => { const p = at(c.clump, 0.8) as P2; const q = at(c.clump, 1) as P2; return Math.atan2((q[0] - p[0]) * c.sg, q[1] - p[1]) * 180 / Math.PI; });
  const N = napeRing(K); const xs = N.map((p) => p[0]);
  return { hemL: lowest(-1), hemR: lowest(1), asym: Math.abs(lowest(-1) - lowest(1)), width: 2 * wmax, tipAngle: tip, nCurtains: K.curt.length, napeWidth: Math.max(...xs) - Math.min(...xs), napeHem: Math.max(...N.map((p) => p[1])) };
}
/** Bornes de la famille dans l'espace des descripteurs (chaque ligne dit d'où vient la borne). */
export const BOB_BOUNDS = {
  hemSide: [BOB_MEASURED.hem[0] - BOB_RANGES.hemAsym[1] / 2 - 0.01, BOB_MEASURED.hem[1] + BOB_RANGES.hemAsym[1] / 2 + 0.01] as const,   // plage mesurée ± demi-asymétrie déclarée (+ 0,01 H de tolérance numérique)
  asym: BOB_RANGES.hemAsym[1] + 0.01,   // asymétrie mesurée sur 06 : 0,125 Fh = 0,076 H ; borne déclarée 0,09 H
  width: [0.9, BOB_MEASURED.width[1] + 0.08] as const,   // bas : plancher DÉDUIT (joues 0,69 H + deux rideaux) ; haut : plage mesurée sur 06 élargie (flare + ondulation, ±0,08 H : ondulation maximale déclarée)
  tipAngle: [BOB_RANGES.fanTip[0] * 1.1 - 8, BOB_RANGES.fanTip[1] * 1.1 + 8] as const,   // amplitude déclarée ± 10 % (gigue de côté) ± 8° (dispersion de la mèche)
  minCurtains: 6, napeMinWidth: 0.8,
} as const;

export function verifyBob(B: BobSpec, P: RibbonProfile = bobProfileOf(buildSleek(bobToSleek(B)))): BobIssue[] {
  const out: BobIssue[] = []; const add = (layer: BobIssue['layer'], detail: string): void => { out.push({ layer, detail }); };
  const S = bobToSleek(B); const K = buildSleek(S);
  for (const i of verifySleek(S, P)) add(i.layer, i.detail);   // calotte, frange, rideaux, matière : couches de `sleek`
  const D = bobDescriptors(B); const nape = napeRing(K); const nx = selfCrossings(nape);
  // — GÉOMÉTRIE —
  if (!nape.every((p) => Number.isFinite(p[0]) && Number.isFinite(p[1]))) add('geometry', 'point non fini dans l\'anneau de nuque'); else if (nx) add('geometry', `anneau de nuque non simple : ${nx} croisement(s)`); else if (signedArea(nape) === 0) add('geometry', 'nuque d\'aire nulle');
  const nb = napeBandsOf(K, P); nb.bands.forEach((b, i) => { const r = b.ring.map((q) => [q[0], q[1]] as P2); if (selfCrossings(r) > 0) add('geometry', `bande de nuque ${i} non simple`); });
  // — ANATOMIE —
  if (D.napeHem > Math.max(D.hemL, D.hemR) + 1e-6) add('anatomy', `ourlet de nuque ${D.napeHem.toFixed(3)} H plus bas que les côtés (${Math.max(D.hemL, D.hemR).toFixed(3)} H)`);
  if (D.napeWidth < BOB_BOUNDS.napeMinWidth) add('anatomy', `nuque large de ${D.napeWidth.toFixed(3)} H : n'enferme pas le cou (≥ ${BOB_BOUNDS.napeMinWidth} H)`);
  if (D.width < BOB_BOUNDS.width[0]) add('anatomy', `silhouette de ${D.width.toFixed(3)} H : plus étroite que joues + rideaux (${BOB_BOUNDS.width[0]} H)`);
  // — STYLE : modelé de la nuque (passe 32) — la nuque est derrière la tête : jamais plus claire que le corps des panneaux ; ses marches vont du plus sombre (près de la mâchoire) au plus clair (ourlet)
  if (nb.base > nb.panel) add('style', `nuque (gris ${nb.base}) plus claire que le corps des panneaux (${nb.panel.toFixed(0)}) : derrière la tête, elle est dans son ombre`);
  if (S.wavy || S.finish) {   // passe 37 : nuque en MÈCHES (pas de marches ordonnées). Plafond = max(panneaux, base + 16) : le générateur plancher la nuque à 30 gris (`max(30, panneaux − 16)`), donc sur des panneaux très sombres elle ne peut pas descendre sous eux (graine 45 : nuque 41, panneaux 39) ; le ton moyen d'une mèche vaut base + 13 en espérance (6 + 10 × avancée + écart tiré ±6), chaque mèche reste sous plafond + 12 (DÉDUIT)
    if (nb.bands.length < 8) add('style', `nuque en mèches : ${nb.bands.length} mèches (au moins 8 : sinon un aplat)`);
    const lim = Math.max(nb.panel, nb.base + 16); const gm = mean(nb.bands.map((b) => b.gray)); if (gm > lim) add('style', `nuque en mèches (gris moyen ${gm.toFixed(0)}) plus claire que les panneaux (${nb.panel.toFixed(0)}, plafond ${lim.toFixed(0)})`);
    nb.bands.forEach((b, i) => { if (b.gray > lim + 12) add('style', `mèche de nuque ${i} (gris ${b.gray}) bien plus claire que les panneaux (${nb.panel.toFixed(0)}, plafond ${lim.toFixed(0)})`); });
  } else nb.bands.forEach((b, i) => { const prev = i === 0 ? nb.base : (nb.bands[i - 1] as { gray: number }).gray; if (!(b.gray > prev)) add('style', `marche de nuque ${i} (gris ${b.gray}) pas plus claire que la précédente (${prev})`); });
  // — FAMILLE (espace des descripteurs) —
  const [h0, h1] = BOB_BOUNDS.hemSide; for (const [n, h] of [['gauche', D.hemL], ['droit', D.hemR]] as const) if (!(h >= h0 && h <= h1)) add('family', `ourlet ${n} ${h.toFixed(3)} H hors de la famille [${h0.toFixed(3)}, ${h1.toFixed(3)}]`);
  if (!(D.asym <= BOB_BOUNDS.asym)) add('family', `asymétrie d'ourlet ${D.asym.toFixed(3)} H > ${BOB_BOUNDS.asym.toFixed(3)} H`);
  if (!(D.width <= BOB_BOUNDS.width[1])) add('family', `silhouette ${D.width.toFixed(3)} H plus large que la famille (≤ ${BOB_BOUNDS.width[1].toFixed(3)} H)`);
  const m = mean(D.tipAngle); if (!(m >= BOB_BOUNDS.tipAngle[0] && m <= BOB_BOUNDS.tipAngle[1])) add('family', `sens moyen des pointes ${m.toFixed(1)}° hors de la famille [${BOB_BOUNDS.tipAngle[0].toFixed(1)}°, ${BOB_BOUNDS.tipAngle[1].toFixed(1)}°]`);
  if (D.nCurtains < BOB_BOUNDS.minCurtains) add('family', `${D.nCurtains} rideaux : au moins ${BOB_BOUNDS.minCurtains} (3 couches par côté)`);
  const R = BOB_RANGES; for (const k of ['hem', 'hemAsym', 'layers', 'lenStep', 'rootStep', 'lockW', 'fanTop', 'fanTip', 'drift', 'wave', 'tipShade', 'flare', 'tail'] as const) { const v = B[k]; const [a, b] = R[k] as readonly [number, number]; if (v < a - 1e-9 || v > b + 1e-9) add('family', `${k} ${v.toFixed(3)} hors de la plage ${a}…${b}`); }
  return out;
}
