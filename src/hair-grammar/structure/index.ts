/**
 * Couche STRUCTURE (compréhension capillaire d'une référence) — barrel. NON importée par `src/index.ts` (profils lourds, étage « extraction / reconstruction » : docs/HAIR-EXTRACTION-METHOD.md règle 6).
 */
export * from './state';
export * from './quat';
export * from './types';
export { rootEvidence, taperShape, textureOf, TH } from './measure';
export { deduceRefPose, deduceVolume, projectVolume, LIFT, MIN_HIT, silhouetteAt } from './volume';
export { buildStructure, structureOf, BUILDER_VERSION } from './build';
export { verifyStructure, type Issue, type IssueCode, type StructureReport } from './verify';
