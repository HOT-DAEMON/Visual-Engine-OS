import type { HairLock, LockRank } from '../../face/hair/types';
import { rankOfWidth } from '../interop';
import { ribbonOutline, ribbonLength, toCell, type Ribbon, type RibbonProfile } from '../ribbon';
import type { V2 } from '../vec';
import type { RefMap, RibbonLink, SolidLink } from './types';

/**
 * NIVEAU HYBRIDE, première étape : chaque ruban de cheveux devient une `HairLock` 2D du moteur principal — polygone, ligne médiane, largeur, ton (d'après le gris MESURÉ), rang — SANS racine 3D :
 * la mèche est une CONTRAINTE de la référence (où elle passe, quelle largeur, quelle valeur), pas une mèche procédurale. Les liens portent `rootKnown: false` / `depthKnown: false`.
 * Le plan de profondeur (devant / derrière le visage) n'est pas lisible dans un trait 2D : toutes les mèches sont au calque `front` ; la suite (racine sur la coque, trajectoire) exige la tête 3D (docs/HAIR-REPR-REMAINING.md).
 */
const MIN_POINTS = 4;
const at = (p: V2, m: RefMap): V2 => ({ x: m.k * p.x + m.tx, y: m.k * p.y + m.ty });
const mean = (xs: readonly number[]): number => xs.reduce((s, v) => s + v, 0) / Math.max(1, xs.length);
/** Gris moyen d'un ruban (0-255) → ton relatif des cheveux (−1…1) : le noir franc de la référence est l'ombre, le gris clair la lumière. Sans gris mesuré : trait d'encre = ombre moyenne. */
export const toneOfGray = (g: number | undefined): number => (g === undefined ? -0.45 : Math.max(-1, Math.min(1, ((g - 110) / 100) * 0.9)));

export interface HybridResult { readonly locks: HairLock[]; readonly links: RibbonLink[]; readonly dropped: { readonly ribbon: number; readonly reason: string }[] }

export function ribbonsToLocks(P: RibbonProfile, map: RefMap, headW: number): HybridResult {
  const hair = P.ribbons.filter((r) => r.role === 'hair'); const f = P.frame; const unit = f.unit;
  const dropped: HybridResult['dropped'] = []; const kept: Ribbon[] = [];
  for (const r of hair) { if (r.p.length < MIN_POINTS) dropped.push({ ribbon: r.id, reason: `moins de ${MIN_POINTS} points` }); else kept.push(r); }
  const lens = kept.map(ribbonLength); const order = [...lens].sort((a, b) => b - a);
  const locks: HairLock[] = []; const links: RibbonLink[] = [];
  kept.forEach((r, i) => {
    const widths = r.p.map((q) => Math.max(0.3, q[2] * unit) * map.k); const spine = r.p.map((q) => at(toCell(f, q[0], q[1]), map));
    const poly = ribbonOutline(r, f, 1, 0.5).map((q) => at(q, map));
    const wMax = Math.max(...widths); const rank: LockRank = rankOfWidth(wMax, headW);
    const w0 = widths[Math.round(widths.length * 0.4)] ?? wMax;
    const tier = Math.min(3, Math.floor((order.indexOf(lens[i] as number) / Math.max(1, order.length)) * 4));
    locks.push({
      poly, rank, tone: toneOfGray(r.g ? mean(r.g) : undefined), layer: 'front', edge: rank === 'mass' || rank === 'main', kind: 'lock', spine, w0, profile: 'ribbon', tier,
      geom: { width: widths, twist: widths.map(() => 0), backface: widths.map(() => false), occlusion: widths.map(() => 0) },
    });
    links.push({ ribbon: r.id, lock: locks.length - 1, relation: 'derivedFrom', rootKnown: false, depthKnown: false });
  });
  return { locks, links, dropped };
}

/**
 * MASSES PLEINES → mèches `mass` / `main` (le hybride des rubans seuls n'en produit presque pas : sur la réf. 04, 45 `fine` et 58 `hairline`). Une masse n'a pas de trajectoire, seulement une SILHOUETTE :
 * l'axe est celui de l'inertie du contour (ACP), la ligne médiane suit la moyenne des tranches transversales (elle épouse donc une masse courbe), la largeur est l'étendue transversale de chaque tranche.
 * Le sens (racine → pointe) N'EST PAS lisible dans une silhouette : l'axe est orienté du haut vers le bas de l'image (convention, pas une mesure) et le lien le dit (`rootKnown: false`).
 * Ton = l'encre (la masse est pleine). Les masses dont la silhouette est dégénérée (moins de 8 points, aire nulle, étendue < 1 px) sont écartées avec leur raison. `offset` = nombre de mèches déjà émises (index des liens).
 */
const SLICES = 6;
export interface SolidHybridResult { readonly locks: HairLock[]; readonly links: SolidLink[]; readonly dropped: { readonly solid: number; readonly reason: string }[] }
export function solidsToLocks(P: RibbonProfile, map: RefMap, headW: number, offset = 0): SolidHybridResult {
  const f = P.frame; const locks: HairLock[] = []; const links: SolidLink[] = []; const dropped: SolidHybridResult['dropped'] = [];
  P.solids.forEach((sm, si) => {
    if (sm.role !== 'hair') return;
    const poly = sm.ring.map(([u, v]) => at(toCell(f, u, v), map));
    if (poly.length < 8) { dropped.push({ solid: si, reason: 'moins de 8 points' }); return; }
    const cx = mean(poly.map((p) => p.x)); const cy = mean(poly.map((p) => p.y));
    let sxx = 0; let syy = 0; let sxy = 0; for (const p of poly) { const dx = p.x - cx; const dy = p.y - cy; sxx += dx * dx; syy += dy * dy; sxy += dx * dy; }
    const th = 0.5 * Math.atan2(2 * sxy, sxx - syy); let ax = Math.cos(th); let ay = Math.sin(th); if (ay < 0 || (ay === 0 && ax < 0)) { ax = -ax; ay = -ay; }
    const t = poly.map((p) => (p.x - cx) * ax + (p.y - cy) * ay); const n = poly.map((p) => -(p.x - cx) * ay + (p.y - cy) * ax);
    const t0 = Math.min(...t); const t1 = Math.max(...t);
    if (!(t1 - t0 >= 1)) { dropped.push({ solid: si, reason: 'étendue < 1 px' }); return; }
    const spine: V2[] = []; const widths: number[] = [];
    for (let k = 0; k < SLICES; k++) {
      const a = t0 + ((t1 - t0) * k) / SLICES; const b = t0 + ((t1 - t0) * (k + 1)) / SLICES; const mid = (a + b) / 2;
      const ns = n.filter((_, i) => (t[i] as number) >= a && (t[i] as number) <= b); const lo = ns.length ? Math.min(...ns) : 0; const hi = ns.length ? Math.max(...ns) : 0;
      const c = (lo + hi) / 2; spine.push({ x: cx + mid * ax - c * ay, y: cy + mid * ay + c * ax }); widths.push(Math.max(0, hi - lo));
    }
    const wMax = Math.max(...widths); if (!(wMax > 0)) { dropped.push({ solid: si, reason: 'largeur nulle' }); return; }
    const rank: LockRank = rankOfWidth(wMax, headW);
    // le contrat veut `spine[0]` près de `poly[0]` : le contour est FERMÉ, on le fait donc commencer au point le plus proche de la racine supposée (rotation circulaire, même forme)
    const s0 = spine[0] as V2; let near = 0; poly.forEach((p, i) => { if (Math.hypot(p.x - s0.x, p.y - s0.y) < Math.hypot((poly[near] as V2).x - s0.x, (poly[near] as V2).y - s0.y)) near = i; });
    locks.push({ poly: [...poly.slice(near), ...poly.slice(0, near)], rank, tone: toneOfGray(0), layer: 'front', edge: rank === 'mass' || rank === 'main', kind: 'lock', spine, w0: widths[Math.round(widths.length * 0.4)] || wMax, profile: 'ribbon', tier: 0, geom: { width: widths, twist: widths.map(() => 0), backface: widths.map(() => false), occlusion: widths.map(() => 0) } });
    links.push({ solid: si, lock: offset + locks.length - 1, relation: 'derivedFrom', rootKnown: false, depthKnown: false });
  });
  return { locks, links, dropped };
}
