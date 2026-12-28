import { applyArchetype } from '../../archetypes';
import { applyExpression } from '../../expressions';
import { apparentWidthRatio, edgeFrames, effectivePupilSize, eyeEdges, eyeTurn, followIris, irisPupilRho, resolveEyePixels } from '../../geometry/eye';
import { toLocal, type LightVector } from '../../lighting/light';
import { headTurnOf, rotateLightForHeadTurn } from '../../lighting/head-turn';
import { foreshortenTransform } from '../../lighting/gaze3d';
import { compileSurface, dominantColor, type Surface } from '../../materials';
import type { EyeSpec } from '../../schema';
import { el, num, urlRef } from '../../core/svg';
import { objectTransform, type CompiledObject } from '../object';
import { irisCenter, irisRadii, openingPath, P, smoothThrough } from './helpers';
import { renderGlobeInner } from './globe-inner';
import { renderLidsAndFold } from './lids-fold';
import { renderLidSurface } from './lid-surface-render';
import { renderSkinRelief } from './skin-relief-render';
import { renderPeriocular } from './periocular-render';
import { renderCompression } from './compression-render';
import { renderEyebrow } from './eyebrow-render';
import { lidHalo } from './lid-paint';
import { inkMixOf } from '../../geometry/eye/envelope-ink';
import { DEFAULT_SKIN } from './default-skin';
import { gradeEye, resolveEyeLook } from './look';
import { flatSurface, flattenEye, isFlat } from './flat-finish';
import { renderClosedEye } from './eye-closed';
import type { OpeningGeometry } from '../../geometry/eye/opening';
import type { Jacobian } from '../../geometry/eye/turn3d';
import { applyCornea } from './cornea';
import { effectiveFinish, eyeLevers } from './appearance-levers';

/**
 * Compile un œil complet : sclère, iris/pupille/regard 3D (globe-inner.ts), paupières/cils/pli
 * (lids-fold.ts), sourcil (eyebrow-render.ts). Ce fichier n'est que l'ORCHESTRATEUR : il calcule le
 * contexte partagé (géométrie de l'ouverture, lumière locale, couleurs de peau/paupière) puis
 * délègue chaque zone visuelle à sa fonction dédiée, et assemble le résultat final.
 */
/** Œil EFFECTIF : archétype, expression, réponse lumineuse de la pupille (EYE-05G), étalonnage — exactement ce que le rendu dessine (réutilisé par `verify/eye.ts`). */
export function resolveEye(rawEye: EyeSpec, sceneIntensity?: number): EyeSpec {
  const posed0 = applyExpression(applyArchetype(rawEye));
  const finish = effectiveFinish(posed0);   // passe 20 : `appearance.shading.mode: 'cel'` sur un œil `shaded` = fini `cel`
  const posed = finish === posed0.finish ? posed0 : { ...posed0, finish };
  // EYE-05G : la réponse lumineuse change la taille AVANT tout le reste (iris détaillé, fibres, pupille lisent la même taille).
  const sized0 = posed.pupil.response.model === 'fixed' ? posed : { ...posed, pupil: { ...posed.pupil, size: effectivePupilSize(posed.pupil, sceneIntensity) } };
  // Passe 43 (`iris.pupilFollow`) : les atomes radiaux de l'iris glissent avec le bord de la pupille, de sa taille au repos à sa taille effective ; identité si le suivi est nul ou si la taille ne change pas.
  const iris = followIris(sized0.iris, irisPupilRho(posed.pupil.shape, posed.pupil.size), irisPupilRho(sized0.pupil.shape, sized0.pupil.size));
  const sized = iris === sized0.iris ? sized0 : { ...sized0, iris };
  return flattenEye(gradeEye(applyCornea(sized)));
}

/**
 * LOD AUTOMATIQUE (EYE-07) : l'œil effectif dont `microdetail.lod.eyePixels` est résolu (explicite > dérivé de `shape.width` × échelle monde × `pixelRatio`),
 * et la largeur en pixels utilisée par le détail atomique de l'iris. Réutilisé par `verify/eye.ts` : le contrôle lit exactement ce que le rendu dessine.
 */
export function withAutoLod(eye: EyeSpec, pixelRatio = 1, widthRatio = 1): { readonly eye: EyeSpec; readonly eyePx: number } {
  const eyePx = resolveEyePixels(eye.microdetail?.lod.eyePixels ?? null, eye.shape.width, eye.transform.scale, pixelRatio, widthRatio);
  return { eye: eye.microdetail ? { ...eye, microdetail: { ...eye.microdetail, lod: { eyePixels: eyePx } } } : eye, eyePx };
}

export function compileEye(rawEye: EyeSpec, worldLight: LightVector, opts: { readonly pixelRatio?: number } = {}): CompiledObject {
  const resolved = resolveEye(rawEye, worldLight.intensity);
  const levers = eyeLevers(rawEye);   // lus sur l'œil brut : `flattenEye` met `appearance` à null (passe 20, appearance-levers.ts)
  // Rotation 3D : modèle `sphere` = enveloppe reprojetée point par point sur la sphère de la tête (turn3d.ts) ; `flat` = écrasement uniforme historique (headWrap).
  // Le LOD lit la largeur APPARENTE de l'œil (raccourcie par la rotation) : un œil vu à 70° n'a pas besoin du détail d'un œil de face.
  const { g0, turned, g } = eyeTurn(resolved);
  // Passe 53 : œil fermé — ni globe ni iris ; la peau du visage reste visible, seuls le modelé, la ligne, les cils et le sourcil sont posés.
  if (resolved.lids.closed) return compileClosed(resolved, g, turned?.jac ?? null, worldLight);
  const { eye, eyePx } = withAutoLod(resolved, opts.pixelRatio ?? 1, apparentWidthRatio(g0, turned));
  const id = eye.id;
  const rot = eye.transform.rotationDeg;
  // Rotation 3D de la tête (voir lighting/head-turn.ts) : s'applique AVANT la rotation 2D dans le
  // plan (`rot`). Le reste du pipeline (highlights compris, via `renderGlobeInner`) continue de
  // recevoir une « lumière du monde » — simplement déjà corrigée pour l'orientation de la tête.
  const headLight = rotateLightForHeadTurn(worldLight, eye.headTurn.yawDeg, eye.headTurn.pitchDeg);
  const L = toLocal(headLight, rot);
  const { rx: irisRx, ry: irisRy } = irisRadii(eye);
  const c = irisCenter(eye, g, turned?.jac ?? null, turned?.centerAt ?? null);
  const skin = dominantColor((eye.skin ?? DEFAULT_SKIN).base);
  const lidColor = dominantColor(eye.lids.material.base);
  const look = resolveEyeLook(eye, skin);
  const th = eye.lids.thickness * eye.shape.height;
  const defs: string[] = [];
  // EYE-07E : bords palpébraux irréguliers (opt-in) — LE MÊME tracé découpe l'ouverture (clip) et guide les bords libres des paupières (lids-fold) : aucun interstice.
  const edges = eyeEdges(eye, g);
  const openD = edges ? `M${P(edges.upper[0]!)}${smoothThrough(edges.upper)}${smoothThrough(edges.lower)}Z` : openingPath(g);

  defs.push(el('clipPath', { id: `${id}-opening` }, [el('path', { d: openD })]));

  // Sclère : sphère vue à travers l'ouverture (l'ombrage sombre naturellement vers les coins).
  const scleraSurface: Surface = {
    bbox: g.bbox,
    curvature: 'sphere',
    draw: (a) => el('path', { d: openD, ...a }),
  };
  // Passe 52 : un œil encré (tracé) ou à ombre teintée garde un BLANC FRANC, comme ses références ; l'ombrage de sphère y dessinait un faux contour gris.
  const sclera = isFlat(eye) || inkMixOf(eye.shape) || eye.lids.paint?.cast ? flatSurface(`${id}-sclera`, scleraSurface, eye.sclera.base) : compileSurface(`${id}-sclera`, scleraSurface, eye.sclera, L, rot);
  defs.push(...sclera.defs);

  const globe = renderGlobeInner(eye, g, c, L, rot, headLight, skin, id, irisRx, irisRy, turned, look, eyePx / eye.shape.width, edges, levers);
  defs.push(...globe.defs);

  const lids = renderLidsAndFold(eye, g, L, skin, lidColor, th, globe.fold, id, look, edges, turned?.jac ?? null);
  defs.push(...lids.defs);

  const lidSurf = renderLidSurface(eye, g, L, skin, id);   // EYE-01B (passe 28) : bombement / visibilité de la paupière supérieure (peau, SOUS le pli et les cils)
  defs.push(...lidSurf.defs);
  const compress = renderCompression(eye, g, skin, lidColor, id, look, edges, eyePx / eye.shape.width);   // EYE-01 (passe 30) : plis de compression (raccord paupière-joue, peau repoussée au-dessus du pli)
  const peri = renderPeriocular(eye, g, L, skin, id, edges ? edgeFrames(g, edges) : undefined);   // EYE-02E (passe 29) : enveloppe périoculaire et raccord paupière-joue (SOUS l'œil)
  defs.push(...peri.defs);
  const relief = renderSkinRelief(eye, g, L, skin);   // EYE-07D (passe 28) : microrelief de la peau périoculaire (hors ouverture)

  const brow = renderEyebrow(eye, g, L, rot, id, turned?.jac ?? null);
  defs.push(...brow.defs);

  // Raccourcissement + parallaxe de la tête entière (même physique que le regard dans l'orbite,
  // voir gaze3d.ts) : enveloppe autour de TOUT le contenu de l'œil, dans son repère local (donc
  // avant la transformation de scène `objectTransform`). Identité exacte à headTurn=0.
  const headRadius = eye.shape.width * 0.9;
  const headProj = headTurnOf(eye.headTurn.yawDeg, eye.headTurn.pitchDeg, headRadius);
  const headWrap = turned ? '' : `translate(${num(headProj.dx)} ${num(headProj.dy)}) ${foreshortenTransform(0, 0, headProj)}`;
  const content = [
    ...peri.under,
    ...lidHalo(eye, g, id),
    sclera.markup,
    el('g', { 'clip-path': urlRef(`${id}-opening`) }, globe.inner),
    ...lidSurf.outside,
    ...compress,
    ...lids.outside,
    ...relief.outside,
    ...brow.outside,
  ];

  const markup = el('g', { transform: objectTransform(eye.transform), ...(levers.opacity < 1 ? { opacity: levers.opacity } : {}) }, [el('g', headWrap ? { transform: headWrap } : {}, content)]);
  return { defs, markup };
}

function compileClosed(eye: EyeSpec, g: OpeningGeometry, jac: Jacobian | null, worldLight: LightVector): CompiledObject {
  const L = toLocal(rotateLightForHeadTurn(worldLight, eye.headTurn.yawDeg, eye.headTurn.pitchDeg), eye.transform.rotationDeg);
  const brow = renderEyebrow(eye, g, L, eye.transform.rotationDeg, eye.id, jac);
  const headProj = headTurnOf(eye.headTurn.yawDeg, eye.headTurn.pitchDeg, eye.shape.width * 0.9);
  const headWrap = jac ? '' : `translate(${num(headProj.dx)} ${num(headProj.dy)}) ${foreshortenTransform(0, 0, headProj)}`;
  const shut = renderClosedEye(eye, g);
  return { defs: [...shut.defs, ...brow.defs], markup: el('g', { transform: objectTransform(eye.transform) }, [el('g', headWrap ? { transform: headWrap } : {}, [...shut.markup, ...brow.outside])]) };
}
