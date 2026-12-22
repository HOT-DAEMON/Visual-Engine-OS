export { EXPRESSION_FAMILIES, type ExpressionFamily, type ExpressionLayer, type CompileOptions, type Variant } from './types';
export { FAMILIES, variantsOf } from './families';
export { compileMouthExpression, applyMouthExpression, combine, mergeDeep } from './compose';
export { eyeEmotionLayers, mouthForEmotion } from './eye-link';
export { PATH_RANGES, EXTENDED_MODES } from './paths';
export { ExpressionLayerSpec, type ExpressionLayerInput } from '../../../schema/face-mouth-grammar';
export { blendLayers, sampleTimeline, sampleFrames, easeFn, type TimelineKey, type Ease, type SampleOptions } from './timeline';
