import { crispPath, smoothPath } from '../blade';
import type { RibbonProfile } from '../ribbon';
import type { SleekIssue } from './verify';
import type { SleekSpec } from './spec';

/**
 * COUCHE DE VÉRIFICATION DE LA PASSE 42 (tranches à coins vifs + glissement de ton sur la calotte et la frange), branchée par `verifySleek`. N'agit QUE si `S.crisp` (sans : passe 41, aucune exigence nouvelle).
 * Deux défauts MESURÉS sur le rendu (docs/HAIR-PASS42-MEASURE.md), deux contrôles :
 *  — GÉOMÉTRIE : écart maximal entre le tracé SVG d'une tranche (Bézier aplati) et son polygone. `smoothPath` arrondit les deux coins de la coupe transversale et DÉPASSE (perle) ; `crispPath` les garde. Borne = `CRISP42.devP99` (unité de tête, p99 des pièces échantillonnées : quelques pointes très fines dépassent sans que la tête soit en défaut).
 *  — STYLE : marche de ton entre deux tranches consécutives d'une même mèche (gris). Une mèche empilée de marches de 4-8 gris se lit comme des carreaux ; la réf. 06 est un dégradé continu. Bornes = `CRISP42.stepMed` / `stepP90`.
 *  — FAMILLE : toute pièce issue de `celLayers` porte `crisp` (un contour lissé mêlé aux autres redonne une perle).
 * Anatomie : cette passe ne déplace aucun sommet (mêmes polygones), donc rien de nouveau à contrôler ici ; `verifySleek` garde ses contrôles anatomiques inchangés.
 */
/** Bornes tirées de 240 têtes (60 graines × sleek / carré / carré ondulé / long ondulé, docs/HAIR-PASS42-MEASURE.md) : écart de tracé p99 PAR TÊTE — lissé 0,0073-0,0113 H, coins vifs ≤ 0,0041 (borne 0,0055) ; marche de ton médiane — lissé 3-5, coins vifs + glissement ≤ 2 (borne 2,6) ; p90 — coins vifs ≤ 8, lissé 4-11 : il NE sépare PAS les deux sorties, c'est un plafond de sanité (9,5). */
export const CRISP42 = { devP99: 0.0055, stepMed: 2.6, stepP90: 9.5 } as const;
const CEL_KIND = /-(band|lit|lit2|rim|fibre|halo|hl|core|streak)$/;
type Pt = readonly [number, number];

/** Points d'un chemin `M … C … Z` produit par `crispPath` / `smoothPath` : extrémités des Bézier cubiques, aplaties en `k` points chacune. */
export function flatten(d: string, k = 6): Pt[] {
  const n = (d.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number); const out: Pt[] = []; let x = n[0] as number; let y = n[1] as number; out.push([x, y]);
  for (let i = 2; i + 5 < n.length + 0; i += 6) {
    const [x1, y1, x2, y2, x3, y3] = n.slice(i, i + 6) as number[] as [number, number, number, number, number, number];
    for (let j = 1; j <= k; j++) { const t = j / k; const m = 1 - t; out.push([m * m * m * x + 3 * m * m * t * x1 + 3 * m * t * t * x2 + t * t * t * x3, m * m * m * y + 3 * m * m * t * y1 + 3 * m * t * t * y2 + t * t * t * y3]); }
    x = x3; y = y3;
  }
  return out;
}
const segDist = (p: Pt, a: Pt, b: Pt): number => { const dx = b[0] - a[0]; const dy = b[1] - a[1]; const L = dx * dx + dy * dy; const t = L > 0 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L)) : 0; return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy)); };
/** Écart de Hausdorff (sens chemin → polygone) : le plus grand éloignement d'un point du chemin lissé au bord du polygone d'origine. */
export function pathDeviation(ring: readonly Pt[], crisp: boolean): number {
  const K = 1000;   // unités de cellule (1 H = 1000) : `smoothPath` / `crispPath` arrondissent à 0,01 ; en hauteurs de tête (≈ 0,3) l'arrondi seul faussait la mesure
  const R = ring.map(([u, v]) => [u * K, v * K] as Pt); const d = (crisp ? crispPath : smoothPath)(R.map(([x, y]) => ({ x, y })), true); let worst = 0;
  for (const p of flatten(d)) { let m = Infinity; for (let i = 0; i < R.length; i++) m = Math.min(m, segDist(p, R[i] as Pt, R[(i + 1) % R.length] as Pt)); if (m > worst) worst = m; }
  return worst / K;
}
/** Marches de ton (gris) entre tranches consécutives d'une même mèche : la tranche suivante REPREND le premier sommet de la précédente (mêmes nœuds, `slice` de `hime/clump.ts`). */
export function toneSteps(P: RibbonProfile): number[] {
  const bands = (P.accessories ?? []).filter((a) => /-band$/.test(a.kind)); const out: number[] = [];
  for (let i = 1; i < bands.length; i++) { const a = bands[i - 1]!; const b = bands[i]!; if (a.kind !== b.kind) continue; const f = b.ring[0] as Pt; if (a.ring.some((p) => p[0] === f[0] && p[1] === f[1])) out.push(Math.abs((b.gray ?? 0) - (a.gray ?? 0))); }
  return out;
}
const q = (a: readonly number[], p: number): number => { const s = [...a].sort((x, y) => x - y); return s.length ? (s[Math.min(s.length - 1, Math.floor(p * (s.length - 1)))] as number) : NaN; };
export const stepStats = (P: RibbonProfile): { n: number; med: number; p90: number } => { const s = toneSteps(P); return { n: s.length, med: q(s, 0.5), p90: q(s, 0.9) }; };

export function verifyPass42(S: SleekSpec, P: RibbonProfile): SleekIssue[] {
  const out: SleekIssue[] = []; if (!S.crisp) return out; const add = (layer: SleekIssue['layer'], detail: string): void => { out.push({ layer, detail }); };
  const A = (P.accessories ?? []).filter((a) => CEL_KIND.test(a.kind));
  const lisses = A.filter((a) => !a.crisp); if (lisses.length) add('family', `${lisses.length} pièce(s) de mèche au contour lissé (premier : ${lisses[0]!.kind}) : une perle parmi des tranches à coins vifs`);
  const devs: number[] = []; let wk = ''; let wd = 0; A.filter((a) => a.crisp && a.ring.length >= 4).forEach((a, i) => { if (i % 9 !== 0) return; const d = pathDeviation(a.ring as readonly Pt[], true); devs.push(d); if (d > wd) { wd = d; wk = a.kind; } });   // 1 pièce sur 9 : le contrôle reste rapide (5 000 pièces par tête)
  const p99 = q(devs, 0.99); if (devs.length >= 20 && p99 > CRISP42.devP99) add('geometry', `tracé des tranches : écart p99 ${p99.toFixed(4)} H à leur polygone (> ${CRISP42.devP99} ; pire : ${wk} ${wd.toFixed(4)}) : coins arrondis ou dépassement`);
  const st = stepStats(P);
  if (st.n >= 20 && st.med > CRISP42.stepMed) add('style', `marche de ton médiane ${st.med} gris entre tranches (> ${CRISP42.stepMed}) : la mèche se lit en carreaux`);
  if (st.n >= 20 && st.p90 > CRISP42.stepP90) add('style', `marche de ton p90 ${st.p90} gris (> ${CRISP42.stepP90})`);
  return out;
}
