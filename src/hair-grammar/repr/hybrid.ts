import type { HairLock, LockRank } from '../../face/hair/types';
import { rankOfWidth } from '../interop';
import { ribbonOutline, ribbonLength, toCell, type Ribbon, type RibbonProfile } from '../ribbon';
import type { V2 } from '../vec';
import type { RefMap, RibbonLink } from './types';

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
