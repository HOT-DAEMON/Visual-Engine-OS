/** Moteur de bouche volumétrique (docs/MOUTH3D.md). */
export { Mouth3D, ToothSpec, SALIVA_STATES, TOOTH_FORMS, type Mouth3DInput } from './schema';
export { assemble, type Assembly } from './assemble';
export { renderMouth, type ViewOptions } from './render/image';
export { renderHeadWithMouth, fitToHead, type HeadOptions } from './host/turntable';
export { fromFaceMouth } from './host/face-bridge';
export { express, EXPRESSIONS, type ExpressionName } from './expressions';
export { animate, blend, poseAt, toMouth, PHONEMES, type Phone } from './speech';
export { generateMouth, SKINS } from './variety';
export { verifyMouth, rotationMatrix, checkArt, checkLegibility, checkHead, crossedCases, crossedCampaign, type Check, type Verdict } from './verify';
export { textToPhones, wordToPhonemes } from '../face/mouth/shared/g2p-fr';
export { applyGrammar } from './host/grammar-bridge';
export { animateSaliva, chew, tremor } from './motion';
export { envelopeFromWav } from './audio';
export type { SalivaState } from './anatomy/saliva-motion';
export { VIS_PARTS, type VisPart } from './schema-style';
