/**
 * TABLE DES AXES COMPOSÉS : pour chaque paramètre du nez, valeur centrale, écart individuel, bornes de tirage et CHARGES sur les quatre
 * facteurs morphologiques globaux. Les charges sont le modèle de CORRÉLATION (problème A de `docs/TODO-RENFORCEMENT.md`) : un nez large n'est
 * pas un nez étroit dont on augmente `width` — sa base, ses ailes, son dorsum, ses narines et sa projection bougent ENSEMBLE.
 * Les valeurs sont des choix de canon artistique, NON mesurés sur des sujets réels.
 *   B = largeur · P = projection · L = longueur · S = chair (épaisseur, rondeur).
 */
export interface AxisLaw {
  readonly mean: number;
  readonly sigma: number;
  readonly lo: number;
  readonly hi: number;
  readonly load?: Partial<Record<Factor, number>>;
}
export const FACTORS = ['B', 'P', 'L', 'S'] as const;
export type Factor = (typeof FACTORS)[number];

const law = (mean: number, sigma: number, lo: number, hi: number, load?: AxisLaw['load']): AxisLaw => ({ mean, sigma, lo, hi, ...(load ? { load } : {}) });
const unit = (mean: number, load?: AxisLaw['load'], sigma = 0.09): AxisLaw => law(mean, sigma, 0, 1, load);
const signed = (mean: number, load?: AxisLaw['load'], sigma = 0.1): AxisLaw => law(mean, sigma, -1, 1, load);
const part = (mean = 0): AxisLaw => law(mean, 0, 0, 1);

export const NOSE_AXES = {
  length: law(0.165, 0.008, 0.115, 0.235, { L: 0.022 }),
  width: law(0.17, 0.009, 0.11, 0.285, { B: 0.032 }),
  nostril: unit(0.62, { B: 0.08 }),
  bridge: unit(0.5, { P: 0.16, B: -0.06 }),
  'root.height': unit(0.5, { P: 0.1, L: 0.1 }),
  'root.depth': unit(0.45, { B: -0.08, P: 0.06 }),
  'root.width': unit(0.5, { B: 0.16 }),
  'dorsum.width': unit(0.5, { B: 0.18, P: -0.08 }),
  'dorsum.curvature': unit(0.55, { P: 0.1 }),
  'tip.width': unit(0.5, { B: 0.13, S: 0.12 }),
  'tip.roundness': unit(0.5, { S: 0.2, B: 0.06 }),
  'tip.projection': unit(0.55, { P: 0.24, B: -0.12 }),
  'tip.rotation': signed(0, { L: -0.18 }, 0.16),
  'tip.alarBlend': unit(0.5, { S: 0.2 }),
  'tip.highlight': unit(0.55, { P: 0.08, S: 0.06 }),
  'alae.thickness': unit(0.5, { S: 0.2, B: 0.06 }),
  'alae.volume': unit(0.55, { S: 0.18, B: 0.08 }),
  'alae.flare': unit(0.5, { B: 0.18 }),
  'alae.attachment': unit(0.5, { S: 0.12 }),
  'nostrils.shape': unit(0.5, { P: 0.16, B: -0.15 }),
  'nostrils.tiltDeg': law(24, 4, 4, 46, { B: -7, P: 4 }),
  'nostrils.columella': unit(0.5, { B: 0.12, S: 0.06 }),
  'nostrils.rim': unit(0.45, { S: 0.18 }),
  'junction.glabella': unit(0.5, { S: 0.1 }),
  'junction.orbital': unit(0.5, { S: 0.12, P: -0.1 }),
  'junction.cheek': unit(0.5, { S: 0.14 }),
  'junction.nasolabial': unit(0.4, { S: 0.12 }),
  'sidewall.slope': unit(0.5, { P: 0.18, B: -0.18 }),
  'sidewall.concavity': unit(0.3, { S: -0.1 }),
  'domes.prominence': unit(0.52, { P: 0.1, S: 0.08 }),
  'domes.separation': unit(0.32, { B: 0.1 }),
  'groove.depth': unit(0.52, { S: 0.1, B: 0.06 }),
  'groove.length': unit(0.6, { S: 0.08 }),
  'base.width': signed(0, { B: 0.34, P: -0.1 }),
  'base.depth': unit(0.5, { P: 0.1 }),
  'columella.hang': signed(0, { P: 0.1, L: 0.12 }, 0.14),
  'philtrum.depth': unit(0.42, { P: 0.08 }),
  'philtrum.width': unit(0.5, { B: 0.14 }),
  'philtrum.blend': unit(0.5, { S: 0.14 }),
  'morph.bridge.width': signed(0, { B: 0.42, P: -0.18 }),
  'morph.bridge.hump': signed(0, undefined, 0.07),
  'morph.bridge.humpAt': law(0, 0.18, -0.5, 1),
  'morph.bridge.irregular': part(),
  'morph.bridge.deviation': signed(0, undefined, 0),
  'morph.tip.size': signed(0, { S: 0.28, B: 0.12 }),
  'morph.tip.point': signed(0, { S: -0.22 }),
  'morph.tip.droop': signed(0, { L: 0.16 }),
  'morph.tip.cleft': part(),
  'morph.tip.deviation': signed(0, undefined, 0),
  'morph.tip.supratip': part(),
  'morph.alae.spread': signed(0, { B: 0.4 }),
  'morph.alae.size': signed(0, { S: 0.24, B: 0.1 }),
  'morph.alae.arch': signed(0, { P: 0.08 }),
  'morph.alae.asymmetry': signed(0, undefined, 0),
  'morph.nostril.size': signed(0, { B: 0.26, P: -0.04 }),
  'morph.nostril.splay': signed(0, { B: -0.2, P: 0.1 }),
  'morph.columella.drop': signed(0, { L: 0.1 }),
  // Ajoutés EN FIN de table : chaque axe consomme le flux d'écarts dans l'ordre, les précédents gardent exactement leurs tirages.
  'morph.bridge.humpSpan': signed(0, undefined, 0.22),
  'morph.bridge.cartilage': signed(0, undefined, 0.13),
  'domes.height': signed(0, undefined, 0.3),
  'domes.pinch': unit(0.05, undefined, 0.12),
} satisfies Record<string, AxisLaw>;
export type NoseAxis = keyof typeof NOSE_AXES;
