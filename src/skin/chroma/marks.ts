import type { MarkGroup, SkinZoneId } from '../../schema';
import { hash, strHash, clamp01, fbm } from './noise';
import { sOf, tOf, zoneOf, zoneWeight, V_MM, HEAD_RADIUS_MM } from './chart';

/**
 * GRAMMAIRE DES MARQUES : toutes les familles sont des réglages d'UNE primitive `Mark` (position anatomique, ellipse orientée, bord, irrégularité,
 * topologie, canaux chromatiques, relief, persistance, hiérarchie artistique). Aucun générateur de rendu par famille.
 * La marque n° i ne dépend que de (graine, famille, i) : augmenter la densité AJOUTE des marques sans déplacer les précédentes.
 */
export type Topology = 'solid' | 'ring' | 'islands' | 'branched';
export interface Mark {
  readonly family: string;
  readonly theta: number; readonly v: number; readonly s: number; readonly t: number;
  /** Demi-axes (mm) et orientation (rad). */
  readonly rs: number; readonly rt: number; readonly angle: number;
  readonly edge: number; readonly irregularity: number; readonly topology: Topology; readonly seed: number;
  /** Canaux : mélanine épidermique / dermique (+), sang (+), dépigmentation (0 … 1). */
  readonly mel: number; readonly derm: number; readonly blood: number; readonly oxy: number; readonly depig: number;
  /** Relief associé (mm, + saillant). */
  readonly relief: number;
  /** 0 … 1 : importance pour l'identité (la traduction artistique ne supprime jamais une marque à 1). */
  readonly salience: number;
}

interface Family {
  readonly zones: readonly (readonly [SkinZoneId, number])[];
  /** Nombre à densité 1 (`patch` : nappes dont la densité règle la taille). */
  readonly count: number; readonly patch?: boolean;
  readonly radius: readonly [number, number];
  readonly edge: number; readonly irregularity: number; readonly topology: Topology;
  readonly mel?: number; readonly derm?: number; readonly blood?: number; readonly oxy?: number; readonly depig?: number; readonly relief?: number;
  readonly symmetric?: boolean; readonly oneSide?: boolean; readonly seasonal?: number; readonly salience: number; readonly elongation: number;
}
export const FAMILIES: Readonly<Record<MarkGroup['family'], Family>> = {
  freckles: { zones: [['cheek', 1], ['noseBridge', 1.6], ['cheekbone', 0.8], ['noseTip', 0.7], ['underEye', 0.6], ['forehead', 0.25], ['chin', 0.08]], count: 520, radius: [0.65, 1.9], edge: 0.35, irregularity: 0.45, topology: 'solid', mel: 0.15, seasonal: 0.8, salience: 0.45, elongation: 0.35 },
  lentigines: { zones: [['forehead', 0.8], ['temple', 1], ['cheekbone', 1], ['noseBridge', 0.5], ['cheek', 0.4]], count: 46, radius: [1.4, 4], edge: 0.14, irregularity: 0.35, topology: 'solid', mel: 0.11, salience: 0.6, elongation: 0.3 },
  sunSpots: { zones: [['forehead', 1], ['cheekbone', 1], ['noseBridge', 1]], count: 150, radius: [1.1, 3.4], edge: 0.5, irregularity: 0.7, topology: 'islands', mel: 0.1, seasonal: 0.5, salience: 0.35, elongation: 0.4 },
  melasma: { zones: [['cheekbone', 1], ['forehead', 1], ['upperLip', 0.6]], count: 8, patch: true, radius: [11, 21], edge: 0.55, irregularity: 0.9, topology: 'islands', mel: 0.055, derm: 0.004, symmetric: true, seasonal: 0.4, salience: 0.75, elongation: 0.45 },
  vitiligo: { zones: [['perioral', 1], ['underEye', 1], ['forehead', 0.7], ['neckSide', 0.6], ['chin', 0.5]], count: 9, patch: true, radius: [7, 19], edge: 0.07, irregularity: 0.85, topology: 'solid', depig: 1, symmetric: true, salience: 1, elongation: 0.35 },
  postInflammatory: { zones: [['cheek', 1], ['jaw', 0.8], ['chin', 0.8], ['forehead', 0.3]], count: 46, radius: [1.4, 4], edge: 0.45, irregularity: 0.55, topology: 'solid', mel: 0.11, blood: 0.008, salience: 0.4, elongation: 0.4 },
  hypopigmented: { zones: [['cheek', 1], ['jaw', 0.5], ['forehead', 0.4]], count: 9, radius: [3.5, 8], edge: 0.45, irregularity: 0.5, topology: 'solid', depig: 0.45, salience: 0.6, elongation: 0.3 },
  nevus: { zones: [['cheek', 1], ['jaw', 0.6], ['forehead', 0.5], ['upperLip', 0.4], ['neckFront', 0.3], ['chin', 0.3], ['temple', 0.3]], count: 10, radius: [1.3, 2.6], edge: 0.1, irregularity: 0.18, topology: 'solid', mel: 0.36, derm: 0.006, salience: 1, elongation: 0.2 },
  raisedNevus: { zones: [['cheek', 1], ['chin', 0.5], ['forehead', 0.4], ['neckSide', 0.3]], count: 6, radius: [1.6, 2.7], edge: 0.16, irregularity: 0.3, topology: 'solid', mel: 0.34, relief: 0.3, salience: 1, elongation: 0.15 },
  cafeAuLait: { zones: [['jaw', 1], ['cheek', 0.7], ['neckSide', 0.8]], count: 1, patch: true, radius: [13, 24], edge: 0.06, irregularity: 0.5, topology: 'solid', mel: 0.075, salience: 1, elongation: 0.6 },
  portWine: { zones: [['cheek', 1], ['temple', 0.4]], count: 4, patch: true, radius: [17, 32], edge: 0.1, irregularity: 0.75, topology: 'solid', blood: 0.11, oxy: 0.6, oneSide: true, salience: 1, elongation: 0.3 },
  friction: { zones: [['jaw', 1], ['neckSide', 1], ['nape', 1]], count: 8, patch: true, radius: [10, 20], edge: 0.8, irregularity: 0.4, topology: 'solid', mel: 0.07, salience: 0.3, elongation: 0.5 },
};

/** Point tiré uniformément dans une région (mm), côté imposé. */
function sampleIn(zone: SkinZoneId, side: -1 | 1, a: number, b: number): { theta: number; v: number } {
  const q = zoneOf(zone)!, r = Math.sqrt(a), ang = b * Math.PI * 2;
  const th = q.theta + q.rt * r * Math.cos(ang), v = q.v + q.rv * r * Math.sin(ang);
  return { theta: q.paired ? side * th : th, v };
}

export function generateMarks(group: MarkGroup, identitySeed: number, season: number): Mark[] {
  const f = FAMILIES[group.family], out: Mark[] = [];
  if (group.density <= 0 || group.intensity <= 0) return out;
  const seed = (identitySeed * 7919 + strHash(group.family) + group.seed * 104729) | 0;
  const zones = group.zones ? group.zones.filter((id) => zoneOf(id)).map((id) => [id, 1] as const) : f.zones;
  if (zones.length === 0) return out;
  const total = zones.reduce((a, [id, w]) => a + w * zoneOf(id)!.rt * zoneOf(id)!.rv * (zoneOf(id)!.paired ? 2 : 1), 0);
  const n = f.patch ? f.count : Math.max(1, Math.round(f.count * group.density));
  const seasonal = group.seasonal ?? f.seasonal ?? 0;
  // Persistance : la part saisonnière d'une marque suit l'exposition solaire (`season` 0 hiver … 1 été).
  const fade = 1 - seasonal * (1 - season) * 0.75;
  const unilateral: -1 | 1 = group.side === 'left' ? -1 : group.side === 'right' ? 1 : hash(seed, 5) < 0.5 ? -1 : 1;
  for (let i = 0; i < n; i++) {
    const r = (k: number): number => hash(seed, i, k);
    // Nappes : elles parcourent les zones à tour de rôle ; semis : tirage pondéré par l'aire.
    let zone = zones[i % zones.length]![0];
    if (!f.patch) { let u = r(1) * total; for (const [id, w] of zones) { u -= w * zoneOf(id)!.rt * zoneOf(id)!.rv * (zoneOf(id)!.paired ? 2 : 1); if (u <= 0) { zone = id; break; } } }
    let side: -1 | 1 = group.side === 'left' ? -1 : group.side === 'right' ? 1 : r(2) < 0.5 ? -1 : 1;
    if (f.oneSide) side = unilateral;
    else if (f.symmetric && group.side === 'both') side = i % 2 === 0 ? -1 : 1;
    // Symétrie (mélasma, vitiligo) : deux nappes jumelles, miroir avec un léger décalage.
    const twin = f.symmetric ? Math.floor(i / 2) : i;
    if (f.symmetric) zone = zones[twin % zones.length]![0];
    const p = sampleIn(zone, side, hash(seed, twin, 3), hash(seed, twin, 4));
    if (f.oneSide) p.theta = unilateral * (Math.abs(p.theta) * 0.75 + 12);
    else if (group.side !== 'both' && (group.side === 'left') !== p.theta < 0) p.theta = -p.theta;
    else if (f.symmetric && !zoneOf(zone)!.paired) p.theta = side * (Math.abs(p.theta) + 3);
    if (zoneWeight(p, 'lips') > 0.3 || zoneWeight(p, 'lidUpper') > 0.6) continue;
    const u = r(6), rad = (f.radius[0] + (f.radius[1] - f.radius[0]) * u * u) * group.size * (f.patch ? 0.45 + 0.75 * group.density : 1);
    // Nappes : seules les `density` premières paires existent.
    if (f.patch && i >= Math.max(1, Math.ceil(f.count * group.density))) break;
    const el = 1 + f.elongation * r(7), k = group.intensity * fade * (0.55 + 0.9 * r(8)) * (f.salience === 1 ? 1.15 : 1);
    out.push({
      family: group.family, theta: p.theta, v: p.v, s: sOf(p.theta), t: tOf(p.v), rs: rad * el, rt: rad / Math.sqrt(el), angle: (r(9) - 0.5) * 2.2,
      edge: f.edge, irregularity: f.irregularity, topology: group.topology ?? f.topology, seed: (seed + i * 31) | 0,
      mel: (f.mel ?? 0) * k, derm: (f.derm ?? 0) * k, blood: (f.blood ?? 0) * k, oxy: f.oxy ?? 0.75, depig: clamp01((f.depig ?? 0) * (0.4 + group.intensity)), relief: (f.relief ?? 0) * group.size, salience: f.salience,
    });
  }
  return out;
}

/**
 * Couverture (0 … 1) d'une marque en un point (mm). `minR` (mm) : plus petit rayon représentable à la résolution de rendu ; en deçà, la marque est
 * élargie et ATTÉNUÉE à énergie constante (préfiltrage : aucun scintillement entre deux tailles d'image).
 */
export function markCoverage(m: Mark, s: number, t: number, minR = 0): number {
  const k = minR > 0 ? Math.max(1, minR / Math.min(m.rs, m.rt)) : 1;
  const rs = m.rs * k, rt = m.rt * k, reach = Math.max(rs, rt) * 1.9;
  const dx = s - m.s, dy = t - m.t;
  if (Math.abs(dx) > reach || Math.abs(dy) > reach) return 0;
  const c = Math.cos(m.angle), sn = Math.sin(m.angle), x = (dx * c + dy * sn) / rs, y = (-dx * sn + dy * c) / rt;
  let d = Math.hypot(x, y);
  if (m.irregularity > 0) d += m.irregularity * 0.55 * fbm(x * 1.7, y * 1.7, 0.5, m.seed, 3);
  if (m.topology === 'branched') d *= 1 + 0.55 * Math.cos(Math.atan2(y, x) * 5 + m.seed % 7 + 2 * fbm(x * 2, y * 2, 2, m.seed, 2));
  const e = Math.max(m.edge, 0.04);
  let cov = 1 - clamp01((d - (1 - e)) / (2 * e));
  cov = cov * cov * (3 - 2 * cov);
  if (cov <= 0) return 0;
  if (m.topology === 'ring') cov *= clamp01((d - 0.45) / 0.3);
  if (m.topology === 'islands') cov *= clamp01(0.55 + 2.6 * fbm(x * 3.1, y * 3.1, 4.2, m.seed + 3, 3));
  return cov / (k * k);
}

/** Index spatial (cases de 8 mm) : le coût par pixel ne dépend que des marques voisines. */
const CELL = 8, S0 = -Math.PI * HEAD_RADIUS_MM - 40, NS = Math.ceil((-2 * S0) / CELL), NT = Math.ceil((1.6 * V_MM) / CELL);
export function indexMarks(marks: readonly Mark[], minR = 0): (s: number, t: number) => readonly Mark[] {
  const grid = new Map<number, Mark[]>(), EMPTY: Mark[] = [];
  for (const m of marks) {
    const reach = Math.max(m.rs, m.rt, minR) * 1.9;
    for (let i = Math.floor((m.s - reach - S0) / CELL); i <= Math.floor((m.s + reach - S0) / CELL); i++) for (let j = Math.floor((m.t - reach) / CELL); j <= Math.floor((m.t + reach) / CELL); j++) {
      if (i < 0 || j < 0 || i >= NS || j >= NT) continue;
      const k = j * NS + i; let a = grid.get(k); if (!a) grid.set(k, (a = [])); a.push(m);
    }
  }
  return (s, t) => grid.get(Math.floor(t / CELL) * NS + Math.floor((s - S0) / CELL)) ?? EMPTY;
}
