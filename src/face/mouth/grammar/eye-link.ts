import type { ExpressionKind } from '../../../expressions/types';
import type { ExpressionLayerInput } from '../../../schema/face-mouth-grammar';
import type { FaceParamsInput } from '../../../schema';
import { applyMouthExpression } from './compose';

/**
 * LIEN YEUX ↔ BOUCHE : les 13 émotions du moteur d'yeux (`expressions/deltas.ts`) traduites en couches de la grammaire. C'est ce qui résorbe la dette de `mouthFor`
 * (générateur aléatoire : seulement `curve` et `open`) : les yeux et la bouche racontent la même émotion avec la MÊME grammaire. `mouthFor` n'est pas modifié (ses graines
 * historiques restent stables) ; ce lien est l'entrée à utiliser pour un visage expressif.
 */
const MAP: Record<ExpressionKind, (k: number) => ExpressionLayerInput[]> = {
  neutral: () => [],
  angry: (k) => [{ family: 'anger', variant: 'compressed', intensity: 0.8 * k }],
  sad: (k) => [{ family: 'sadness', variant: 'downturned', intensity: k }],
  fearful: (k) => [{ family: 'fear', variant: 'stretched', intensity: 0.85 * k }],
  anguished: (k) => [{ family: 'pain', variant: 'wince', intensity: 0.55 * k }, { family: 'sadness', variant: 'quiver', intensity: 0.5 * k, tremor: 0.6 }],
  melancholic: (k) => [{ family: 'sadness', variant: 'pout', intensity: 0.5 * k }],
  drowsy: (k) => [{ family: 'sadness', variant: 'downturned', intensity: 0.2 * k }],
  surprised: (k) => [{ family: 'surprise', variant: 'gasp', intensity: k }],
  sulky: (k) => [{ family: 'sadness', variant: 'pout', intensity: k }],
  furious: (k) => [{ family: 'anger', variant: 'snarl', intensity: k }],
  joyful: (k) => [{ family: 'laugh', variant: 'open', intensity: 0.85 * k }],
  smiling: (k) => [{ family: 'smile', variant: 'slight', intensity: k }, { family: 'smile', variant: 'wide', intensity: 0.35 * k }],
  fierce: (k) => [{ family: 'anger', variant: 'clenched', intensity: k }],
  stressed: (k) => [{ family: 'defiance', variant: 'tight', intensity: 0.7 * k }, { family: 'fear', variant: 'tremble', intensity: 0.25 * k, tremor: 0.5 }],
};

export const eyeEmotionLayers = (kind: ExpressionKind, intensity = 1): ExpressionLayerInput[] => MAP[kind](Math.max(0, Math.min(1, intensity)));
/** Patch de bouche d'une émotion d'yeux, relatif à la morphologie `base`. */
export const mouthForEmotion = (kind: ExpressionKind, intensity = 1, base: FaceParamsInput = {}): FaceParamsInput => applyMouthExpression(base, eyeEmotionLayers(kind, intensity));
