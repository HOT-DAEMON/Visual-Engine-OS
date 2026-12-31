import { memoPure } from '../../perf';
import type { Vec } from '../../geometry/eye/primitives';
import type { FaceParams } from '../../schema';
import type { FaceLandmarks } from '../landmarks';
import { alaGeometry } from './alae';
import { resolveNoseConstraints } from './constraints';
import { noseRegions } from './regions';
import { DORSUM_SAMPLES, dorsumGeometry } from './dorsum';
import { noseFrame } from './frame';
import { deloop } from './deloop';
import { alaeWithinCrest, dorsumWithinAlae, tipWithinAlae } from './within-alae';
import { junctionGeometry } from './junctions';
import { isLopsided } from './morph';
import { hasSides } from './sides';
import { nostrilGeometry } from './nostrils';
import { noseProfile } from './profile';
import { tipGeometry } from './tip';
import type { NoseGeometry } from './types';

export type { NoseGeometry, NoseAlaGeo, NostrilGeo, NoseTipGeo, NoseRootGeo, NoseDorsumGeo, NoseJunctionsGeo } from './types';
export { noseFrame, tipLift, type NoseFrame } from './frame';
export { resolveNoseConstraints, type NoseConstraint, type ResolvedNose } from './constraints';
export type { NoseRegionsGeo, NoseSidewallGeo, NoseDomeGeo, NoseGrooveGeo, NostrilRegionGeo } from './regions-types';
export { noseProfile, type NoseProfile } from './profile';
export { noseArchetype, noseArchetypeResidual, NOSE_ARCHETYPE_NAMES, REPRODUCIBLE_MAX, type NoseArchetypeName } from './archetypes';
export { widthProfile25, type WidthProfile } from './measure';
export { noseView, equivalentEllipse, convexHull, type NoseView, type NoseEllipse, type NoseTriangle, type NoseTriangleMetrics, type NoseFrameMetrics, frameMetrics } from './underview';
export { identifyAngles, normaliseModel, type IdentifiedAngles, type ObservedView, type ObservedScale } from './underview-identify';

/**
 * Moteur de nez : assemble les sous-composants dans l'ordre anatomique racine → dorsum → pointe → ailes → narines → raccords.
 * Fonction PURE et déterministe : mêmes `FaceParams` et mêmes repères → mêmes sommets. Le nez ne porte aucune coordonnée propre :
 * tout dérive de `faceLandmarks` (canthi, ligne des yeux, base du nez, bouche, orbites), donc il suit le visage quand on le déplace.
 */
function noseGeometryRaw(p: FaceParams, lm: FaceLandmarks): NoseGeometry {
  const F = noseFrame(p, lm);
  const { root, dorsum: rawDorsum } = dorsumGeometry(p, F);
  const prof = noseProfile(p, F, DORSUM_SAMPLES, root.depthPx);
  const rawTip = tipGeometry(p, F, rawDorsum.deviationPx, prof.projectionPx);
  // Contraintes anatomiques (T2) : arbitrage des axes indépendants AVANT de construire les volumes qui en dépendent.
  const R = resolveNoseConstraints(p, F, lm);
  const rawAlae = alaGeometry(p, F, rawTip.c.x, R.baseWidth);
  // fini `sculpted` : les crêtes des ailes sont la largeur du nez ; leur contour, la pointe et l'arête restent en deçà (`within-alae.ts`)
  const sculpted = p.nose.finish === 'sculpted';
  const alae = sculpted ? alaeWithinCrest(rawAlae) : rawAlae;
  const tip = sculpted ? tipWithinAlae(rawTip, p.nose.morph.tip.cleft, alae) : rawTip, dorsum = sculpted ? dorsumWithinAlae(rawDorsum, alae) : rawDorsum;
  const nostrils = nostrilGeometry(p, F, alae);
  // Silhouette : paroi droite (racine → supra-pointe), puis le bord EXTÉRIEUR de l'aile droite dans son ordre de parcours (jonction → crête → attache),
  // puis le seuil jusqu'à la columelle ; le côté gauche en est le miroir parcouru à l'envers. Aucun point n'est trié : le contour ne se recoupe pas.
  const wallR: Vec[] = dorsum.axis.map((q, i) => ({ x: q.x + (dorsum.wallHalf[i] as number), y: q.y }));
  const sill: Vec = { x: F.colHalf, y: alae.right.base.y + 0.002 * F.H };
  const right = [...wallR, ...alae.right.outerEdge, sill];
  // Nez dissymétrique (axes de forme) : le côté gauche a sa propre paroi et sa propre aile ; sinon il est le miroir exact du droit.
  const left = isLopsided(p.nose.morph) || hasSides(p.nose)
    ? [...dorsum.axis.map((q, i) => ({ x: q.x - (dorsum.wallHalf[i] as number), y: q.y })), ...alae.left.outerEdge, { x: -F.colHalf, y: alae.left.base.y + 0.002 * F.H }]
    : right.map((q) => ({ x: -q.x, y: q.y }));
  // La construction historique redescend sous la jonction haute de l'aile et se croise (997 nez sur 1 000). Le fini `sculpted` la déboucle ;
  // `veil` la garde telle quelle pour ne pas déplacer les ombres de contact des graines existantes.
  const raw = [...right, ...[...left].reverse()];
  const silhouette = sculpted ? deloop(raw) : raw;
  return {
    widthPx: F.nw,
    baseY: F.baseY,
    alarY: F.alarY,
    root,
    dorsum,
    tip,
    alae,
    nostrils,
    columella: { half: F.colHalf, topY: F.tipY, bottomY: F.baseY + 0.006 * F.H },
    profile: prof.points,
    junctions: junctionGeometry(p, F, lm, alae),
    silhouette,
    regions: noseRegions({ p, F, lm, R, dorsum, tip, alae, nostrils }),
  };
}

/** Version mémoïsée par contenu (fonction pure : voir `src/perf/content-cache.ts`) ; temps compté dans l'étape `geometry`. */
export const noseGeometry: (p: FaceParams, lm: FaceLandmarks) => NoseGeometry = memoPure('noseGeometry', 'geometry', noseGeometryRaw, 512);
export * from './grammar';
