import { clamp } from '../../core/math';
import type { FaceParams } from '../../schema';
import type { FaceLandmarks } from '../landmarks';
import { bipolar } from './morph';
import { flareK, narrowestFlare } from './sides';

/**
 * Cadre du nez : les quelques grandeurs (px) dont dépendent TOUS les sous-composants, calculées une seule fois depuis `FaceParams`
 * et les repères du visage. Aucun sous-composant ne recalcule ces valeurs : c'est ce qui garantit qu'ils se raccordent.
 */
export interface NoseFrame {
  readonly W: number;
  readonly H: number;
  /** Largeur totale des ailes. */
  readonly nw: number;
  readonly baseY: number;
  readonly tipY: number;
  /** Repère vertical des ailes et des narines : la pointe SANS sa chute (`morph.tip.droop` ne déplace que le lobule). */
  readonly alarY: number;
  readonly rootY: number;
  /** Demi-écart inter-canthal (le nez naît entre les canthi internes). */
  readonly canthusHalf: number;
  readonly rootHalf: number;
  readonly dorsumHalf: number;
  readonly tipHalf: number;
  readonly tipRy: number;
  /** Abscisse du point le plus saillant d'une aile. */
  readonly alarX: number;
  readonly colHalf: number;
}

/** Hauteur de la pointe au-dessus de la base du nez (fraction de H) : 0,035 pointe neutre ; relevée → plus haut, abaissée → plus bas. */
export const tipLift = (rotation: number, droop = 0): number => {
  const lift = 0.035 + 0.012 * rotation;
  // Chute / retroussement : la pointe reste toujours au-dessus de la base (plancher 0,016 H) et sous le dorsum (plafond 0,065 H).
  return droop === 0 ? lift : clamp(lift - 0.022 * droop, 0.016, 0.065);
};

/** La pointe reste nettement plus étroite que les ailes (règle `alae-wider-than-tip` : crête ≥ 1,4 × demi-pointe). */
const TIP_IN_ALAE = 1.45;

/** Plafond du lobule : l'aile la PLUS PETITE (asymétrie, ±22 %) doit encore le dépasser. */
export const tipCeiling = (alarX: number, asymmetry: number, flare = 0): number => (alarX * (1 - 0.2 * Math.abs(asymmetry)) * flareK(flare)) / TIP_IN_ALAE;

/** Demi-largeur DEMANDÉE du lobule (avant l'arbitrage `tip-inside-alae`). */
export const requestedTipHalf = (p: FaceParams, nw: number): number => nw * (0.12 + 0.1 * p.nose.tip.width) * bipolar(p.nose.morph.tip.size, 0.55, 1.85);

export function noseFrame(p: FaceParams, lm: FaceLandmarks): NoseFrame {
  const n = p.nose;
  const { W, H } = lm;
  const nw = n.width * W;
  const canthusHalf = Math.abs(lm.innerCanthus.right.x);
  // Racine : entre le niveau des canthi internes (0) et 0,09 H au-dessus (1), sans jamais passer sous la limite des sourcils.
  const rootY = Math.max(lm.browLimitY + 0.01 * H, lm.eyeY - (0.015 + 0.075 * n.root.height) * H);
  const m = n.morph;
  const alarX = (nw / 2) * (0.86 + 0.28 * n.alae.flare) * bipolar(m.alae.spread, 0.74, 1.3);
  const tipHalf = Math.min(requestedTipHalf(p, nw), tipCeiling(alarX, m.alae.asymmetry, narrowestFlare(p.nose)));
  return {
    W,
    H,
    nw,
    baseY: lm.noseBaseY,
    tipY: lm.noseBaseY - tipLift(n.tip.rotation, m.tip.droop) * H,
    alarY: lm.noseBaseY - tipLift(n.tip.rotation) * H,
    rootY,
    canthusHalf,
    // La racine reste plus étroite que l'écart entre les canthi (≤ 85 %) : le nez ne mord pas sur les yeux.
    rootHalf: clamp(canthusHalf * (0.45 + 0.4 * n.root.width), 1, canthusHalf * 0.85),
    dorsumHalf: nw * (0.12 + 0.1 * n.dorsum.width) * bipolar(m.bridge.width, 0.45, 1.9),
    tipHalf,
    // Pointe pointue : plus haute que large ; bulbeuse : proche du cercle.
    tipRy: tipHalf * (1.25 - 0.35 * n.tip.roundness) * (1 + 0.22 * Math.max(0, m.tip.droop)),
    alarX,
    colHalf: nw * (0.04 + 0.07 * n.nostrils.columella),
  };
}
