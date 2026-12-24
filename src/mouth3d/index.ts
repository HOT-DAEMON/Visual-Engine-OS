/** Moteur de bouche volumétrique (docs/MOUTH3D.md). */
export { Mouth3D, ToothSpec, SALIVA_STATES, type Mouth3DInput } from './schema';
export { assemble, type Assembly } from './assemble';
export { renderMouth, type ViewOptions } from './render/image';
export { renderHeadWithMouth, fitToHead, type HeadOptions } from './host/turntable';
export { fromFaceMouth } from './host/face-bridge';
export { express, EXPRESSIONS, type ExpressionName } from './expressions';
export { animate, blend, poseAt, toMouth, PHONEMES, type Phone } from './speech';
export { generateMouth, SKINS } from './variety';
export { verifyMouth, rotationMatrix, type Check, type Verdict } from './verify';
