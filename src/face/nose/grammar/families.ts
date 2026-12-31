import type { NoseAxis } from './axes';

/**
 * FAMILLES MORPHOLOGIQUES (niveau 2) : chacune DÉPLACE des valeurs centrales dans toutes les régions à la fois (racine, dorsum, pointe, ailes, base).
 * Elle ne fige rien : écarts individuels et facteurs globaux continuent de varier à l'intérieur. `weight` = fréquence relative du tirage au hasard.
 */
export interface NoseFamilyLaw {
  readonly label: string;
  readonly weight: number;
  readonly shape: 'straight' | 'concave' | 'convex' | 'asymmetric';
  readonly set: Partial<Record<NoseAxis, number>>;
}

export const NOSE_FAMILIES = {
  droit: { label: 'droit', weight: 14, shape: 'straight', set: { bridge: 0.55, 'tip.roundness': 0.45 } },
  grec: { label: 'grec (long, racine haute, arête continue)', weight: 7, shape: 'straight', set: { length: 0.188, 'root.height': 0.85, 'root.depth': 0.12, bridge: 0.7, 'morph.bridge.width': -0.25, 'junction.glabella': 0.85, 'tip.rotation': -0.05 } },
  aquilin: { label: 'aquilin (arête convexe, bosse médiane)', weight: 10, shape: 'convex', set: { length: 0.182, 'morph.bridge.hump': 0.62, 'morph.bridge.humpAt': -0.1, 'morph.bridge.humpSpan': 0.55, 'dorsum.curvature': 0.75, bridge: 0.68, 'tip.projection': 0.66, 'tip.rotation': -0.3, 'morph.tip.droop': 0.35, 'root.depth': 0.4, 'alae.flare': 0.42, 'nostrils.shape': 0.65 } },
  busque: { label: 'busqué (bosse haute et courte, profil en S)', weight: 7, shape: 'convex', set: { 'morph.bridge.hump': 0.9, 'morph.bridge.humpAt': -0.45, 'morph.bridge.humpSpan': -0.25, 'morph.bridge.cartilage': -0.3, 'dorsum.curvature': 0.85, 'root.depth': 0.7, 'morph.tip.droop': 0.12, bridge: 0.66, 'junction.glabella': 0.25 } },
  retrousse: { label: 'retroussé (arête concave, pointe relevée)', weight: 9, shape: 'concave', set: { length: 0.142, 'tip.rotation': 0.68, 'morph.tip.droop': -0.55, 'morph.bridge.hump': -0.25, 'morph.bridge.humpAt': 0.2, 'morph.bridge.cartilage': -0.55, 'dorsum.curvature': 0.65, 'morph.alae.arch': 0.25, 'morph.tip.size': -0.12, 'nostrils.shape': 0.3, 'domes.height': 0.45 } },
  ensellure: { label: 'ensellé (racine creusée)', weight: 6, shape: 'concave', set: { 'morph.bridge.hump': -0.75, 'morph.bridge.humpAt': -0.5, 'root.depth': 0.8, 'root.height': 0.3, bridge: 0.3, 'morph.tip.size': 0.2, 'tip.rotation': 0.25 } },
  bouton: { label: 'bouton (court, petit, rond)', weight: 6, shape: 'concave', set: { length: 0.128, width: 0.138, bridge: 0.24, 'root.height': 0.2, 'tip.roundness': 0.85, 'morph.tip.size': 0.18, 'morph.alae.size': -0.4, 'morph.nostril.size': -0.35, 'tip.rotation': 0.35, 'morph.tip.droop': -0.2, 'groove.depth': 0.38 } },
  epate: { label: 'épaté (large et plat, base large)', weight: 12, shape: 'straight', set: { width: 0.222, 'morph.alae.spread': 0.55, 'base.width': 0.6, 'morph.bridge.width': 0.6, bridge: 0.25, 'root.depth': 0.25, 'root.height': 0.28, 'tip.projection': 0.35, 'tip.width': 0.68, 'tip.roundness': 0.7, 'sidewall.slope': 0.18, 'morph.nostril.size': 0.4, 'nostrils.shape': 0.3, 'nostrils.tiltDeg': 14, 'alae.thickness': 0.64 } },
  charnu: { label: 'charnu (pointe bulbeuse)', weight: 9, shape: 'straight', set: { 'morph.tip.size': 0.7, 'tip.roundness': 0.88, 'tip.width': 0.68, 'tip.alarBlend': 0.3, 'alae.thickness': 0.7, 'alae.volume': 0.75, 'morph.alae.size': 0.4, 'morph.tip.supratip': 0.4, 'domes.prominence': 0.68, 'domes.height': -0.3 } },
  fin: { label: 'fin (étroit, saillant, pointu)', weight: 8, shape: 'straight', set: { width: 0.134, 'morph.alae.spread': -0.55, 'morph.bridge.width': -0.65, bridge: 0.8, 'sidewall.slope': 0.82, 'tip.projection': 0.75, 'tip.width': 0.28, 'tip.roundness': 0.18, 'morph.tip.size': -0.35, 'morph.tip.point': 0.6, 'alae.thickness': 0.28, 'nostrils.shape': 0.82, 'morph.nostril.size': -0.15, 'base.width': -0.4, 'tip.alarBlend': 0.35, 'domes.pinch': 0.5 } },
  tombant: { label: 'tombant (pointe basse, columelle visible)', weight: 6, shape: 'convex', set: { length: 0.192, 'morph.tip.droop': 0.8, 'tip.rotation': -0.65, 'dorsum.curvature': 0.45, 'morph.bridge.hump': 0.2, 'morph.bridge.cartilage': 0.6, 'columella.hang': 0.55, 'morph.columella.drop': 0.45, 'tip.projection': 0.68, 'morph.alae.arch': 0.3, 'junction.nasolabial': 0.6, 'domes.height': -0.5 } },
  bifide: { label: 'bifide (deux dômes séparés)', weight: 2, shape: 'straight', set: { 'morph.tip.cleft': 0.75, 'domes.separation': 0.85, 'domes.prominence': 0.75, 'tip.width': 0.74, 'morph.tip.size': 0.3, 'morph.tip.point': -0.35 } },
  devie: { label: 'dévié (arête en C ou en S)', weight: 4, shape: 'straight', set: { bridge: 0.62, 'morph.bridge.hump': 0.15 } },
  cabosse: { label: 'cabossé (arête irrégulière)', weight: 3, shape: 'convex', set: { 'morph.bridge.irregular': 0.75, 'morph.bridge.hump': 0.35, 'morph.bridge.humpSpan': -0.25, bridge: 0.65, 'morph.tip.point': -0.25, 'groove.depth': 0.65 } },
} satisfies Record<string, NoseFamilyLaw>;

export type NoseFamily = keyof typeof NOSE_FAMILIES;
export const NOSE_FAMILY_NAMES = Object.keys(NOSE_FAMILIES) as NoseFamily[];
