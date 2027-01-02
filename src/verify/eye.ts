import { svgCostMs, svgFeatures, SVG_COST_MAX_MS } from './eye-cost';
import { checkShapeFamily } from './eye-shape51';
import { pointInPolygon, irisShareInOpening, IRIS_FIT, applyTurnAbout, turnedHalfExtents, apparentWidthRatio, edgeFrames, edgePolygon, eyeEdges, eyeTurn, openingPolygon, eyeLashSet, upperFrame, lowerFrame, placeHighlights, pupilKeepOut, pupilContoursAll, pupilOccludedByStar, pupilContours, scleraVessels, microLod, effectivePupilSize, type Vec } from '../geometry/eye';
import { halfVectorXY, lightVector, toLocal, type LightVector } from '../lighting/light';
import { rotateLightForHeadTurn } from '../lighting/head-turn';
import { compileEye, resolveEye, withAutoLod } from '../render/eye/eye';
import { irisCenter, irisRadii } from '../render/eye/helpers';
import { dominantColor } from '../materials';
import { EyeSpec } from '../schema';
import { REFERENCE_LIGHT } from './face-engine';
import { checkEyeEnvelope } from './eye-envelope';
import { checkEyeCornea } from './eye-cornea';
import { checkIrisFibres } from './eye-iris-fibres';
import { checkEyeLashes, type LashMetrics } from './eye-lashes';
import { checkCanthusLines } from './eye-canthus-lines';
import { checkCorneaProjection, checkLowerLid, checkPlica } from './eye-periocular';
import { checkEyeSkinSurface } from './eye-skin';
import { checkOrbitTone } from './eye-orbit-tone';
import { checkAnatomy40 } from './eye-anatomy40';
import { checkIrisConstellation } from './eye-iris-style41';
import { checkScleraTexture } from './eye-sclera-texture42';
import { checkPupilFollow } from './eye-pupil-follow43';
import { checkPupil47 } from './eye-pupil47';
import { checkLids48 } from './eye-lids48';
import { checkIris48 } from './eye-iris48';
import { checkIris49 } from './eye-iris49';
import { checkMotifs50 } from './eye-motifs50';
import { checkPass52 } from './eye-pass52';
import { checkClosedEye } from './eye-closed';
import { checkIrisPaint } from './eye-iris-paint';
import { checkIrisArt } from './eye-iris-art54';
import { verifyEyeRelations } from './eye-relations';
import { checkPupil49 } from './eye-pupil49';
import { checkFeatureVariation } from './eye-variation45';
import { checkRichVariation } from './eye-variation46';
import { checkCompression, checkInnerVisibility, checkOrbit } from './eye-compression-orbit';
import { checkMargin } from './eye-margin';
import { checkCanthiAndFold, checkCreaseAndEdges, checkLidTension, checkPeriocular } from './eye-lids-canthi';
import { checkEyeAppearance } from './eye-appearance';
import { checkEyeClearance, checkSecondaryHighlight } from './eye-clearance';
import { isFlat } from '../render/eye/flat-finish';
import { check, report, type Check, type Report } from './types';

/**
 * VÉRIFICATION DU RENDU D'UN ŒIL — trois couches chiffrées (même contrat que `verifyFace`, voir types.ts) :
 *  - geometry : nombres finis (spec ET svg), ouverture simple (sans auto-intersection) et d'aire > 0, iris qui rencontre l'ouverture, pupille(s)
 *    STRICTEMENT dans l'iris, reflets confinés, vaisseaux hors iris, œil non retourné derrière le crâne (modèle sphère) ;
 *  - anatomy  : proportions iris/ouverture, pupille/iris, aspect de l'iris, fraction d'iris visible (paupière haute), centre de l'iris dans
 *    l'ouverture, reflet physique du côté de la lumière ;
 *  - style    : coût (filtres, poids du SVG), contraste iris/sclère, pupille plus sombre que l'iris, reflets plus clairs que l'iris.
 * `error` invalide le rapport ; `warn` signale un défaut esthétique ou de plausibilité sans l'invalider (les styles stylisés — chibi, cercle… —
 * sortent volontairement des bornes humaines : ils déclenchent des `warn`, jamais des `error`).
 */
const lum = (hex: string): number => {
  const c = [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * (c[0] as number) + 0.7152 * (c[1] as number) + 0.0722 * (c[2] as number);
};
const ccw = (a: Vec, b: Vec, c: Vec): number => (c.y - a.y) * (b.x - a.x) - (b.y - a.y) * (c.x - a.x);
const crosses = (a: Vec, b: Vec, c: Vec, d: Vec): boolean => ccw(a, c, d) * ccw(b, c, d) < 0 && ccw(a, b, c) * ccw(a, b, d) < 0;
const area = (poly: readonly Vec[]): number => Math.abs(poly.reduce((s, p, i) => { const q = poly[(i + 1) % poly.length] as Vec; return s + (p.x * q.y - q.x * p.y); }, 0)) / 2;

export interface EyeMetrics {
  readonly openingArea: number;
  readonly irisToOpeningWidth: number;
  readonly pupilToIris: number;
  readonly irisVisible: number;
  readonly filters: number;
  readonly svgBytes: number;
  readonly lashes: LashMetrics;
}
export interface EyeReport extends Report { readonly metrics: EyeMetrics; }

export function verifyEye(input: unknown, light: LightVector = lightVector(REFERENCE_LIGHT)): EyeReport {
  const raw = EyeSpec.parse(input);
  const eye = resolveEye(raw, light.intensity);
  const out: Check[] = [];
  const { g0, turned, g } = eyeTurn(eye); const ht = eye.headTurn;
  if (eye.lids.closed) {   // passe 53 : œil fermé (eye-closed.ts) — ni ouverture ni iris à mesurer
    const c = compileEye(raw, light), s = c.defs.join('') + c.markup;
    return { ...report(checkClosedEye(eye, g, s)), metrics: { openingArea: 0, irisToOpeningWidth: 0, pupilToIris: 0, irisVisible: 0, filters: (s.match(/<filter /g) ?? []).length, svgBytes: s.length, lashes: { upperCount: eye.lashes.upper.count, lowerCount: 0, medianPosition: 0, maxLengthOverWidth: 0, outwardShare: 0, worstRootDist: 0 } } };
  }
  const lodEye = withAutoLod(eye, 1, apparentWidthRatio(g0, turned)).eye; // exactement l'œil que le rendu dessine (LOD, raccourcissement de rotation compris)
  const edges = eyeEdges(lodEye, g); const fr = edges ? edgeFrames(g, edges) : null; // bords irréguliers : cils et contour lus sur le tracé réellement dessiné
  const { rx: irisRx, ry: irisRy } = irisRadii(eye);
  const c = irisCenter(eye, g, turned?.jac ?? null, turned?.centerAt ?? null);
  const poly = edges ? edgePolygon(edges) : openingPolygon(g);
  const compiled = compileEye(raw, light);
  const svg = compiled.defs.join('') + compiled.markup;

  // ---- geometry ----------------------------------------------------------------------------------------------
  const ctrl = [g.pi, g.po, g.u1, g.u2, g.l1, g.l2, c];
  out.push(check('geometry', 'eye-finite', '==', Number(ctrl.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y))), 1, 'une coordonnée de l’enveloppe ou du centre de l’iris n’est pas finie'));
  out.push(check('geometry', 'svg-finite', '==', Number(!/NaN|Infinity|undefined/.test(svg)), 1, 'le SVG contient NaN, Infinity ou undefined'));
  let selfX = 0;
  for (let i = 0; i < poly.length; i++) for (let j = i + 2; j < poly.length; j++) {
    if (i === 0 && j === poly.length - 1) continue;
    if (crosses(poly[i] as Vec, poly[(i + 1) % poly.length] as Vec, poly[j] as Vec, poly[(j + 1) % poly.length] as Vec)) selfX++;
  }
  out.push(check('geometry', 'opening-simple', '==', selfX, 0, 'l’ouverture palpébrale se recoupe elle-même'));
  const openingArea = area(poly);
  // Passe 54 (audit universel § 10) : un œil volontairement plissé (`openness` < 0,3, jusqu'au clignement) n'est pas « dégénéré » : les deux planchers suivent alors l'ouverture demandée.
  const squint = eye.shape.openness < 0.3 ? eye.shape.openness : 1;
  out.push(check('geometry', 'opening-area', '>=', openingArea / (g.w * g.h || 1), 0.15 * squint, 'ouverture quasi dégénérée (aire trop petite devant w × h)'));
  // Rotation de tête (modèle `sphere`) : le rendu dessine l'iris dans son repère puis lui applique la matrice locale de la projection (`turnT`, globe-inner.ts) — on mesure l'iris TEL QUE DESSINÉ.
  const turnJac = turned?.jac ?? null;
  const toDrawn = (p: Vec): Vec => (turnJac ? applyTurnAbout(p, c, turnJac) : p);
  const irisVisible = irisShareInOpening(c, irisRx, irisRy, turnJac, poly);
  out.push(check('geometry', 'iris-meets-opening', '>=', irisVisible, 0.2 * squint, 'l’iris est presque entièrement hors de l’ouverture'));
  const pc = pupilContours(eye.pupil, eye.pupil.size, irisRx, irisRy, eye.seed);
  const worst = Math.max(...pc.contours.flatMap((k) => k.map((p) => Math.hypot(p.x / irisRx, p.y / irisRy))));
  out.push(check('geometry', 'pupil-inside-iris', '<=', worst, IRIS_FIT, 'la pupille sort de l’iris'));
  if (eye.highlights.list.length) {
    const L = toLocal(rotateLightForHeadTurn(light, ht.yawDeg, ht.pitchDeg), eye.transform.rotationDeg);
    const placed = placeHighlights(eye.highlights.list, { c, irisRx, irisRy, half: halfVectorXY(L), bbox: g.bbox, keepOut: pupilKeepOut(eye, irisRx, irisRy), keepOutSecondary: pupilContoursAll(eye, irisRx, irisRy) });
    // Passe 37 : le contenu du globe est découpé par l'ouverture au rendu (`eye.ts`, clipPath `-opening`) ; un reflet ANCRÉ À L'IRIS (`confine: 'iris'`) plus grand qu'une ouverture quasi fermée (identité 447, ouverture 0,19) déborde donc la boîte sans jamais être dessiné dehors.
    // Ceux-là sont exemptés de la règle de boîte (leur confinement est celui de l'iris, garanti par `placeHighlights`) ; la part rognée ou cachée par les paupières est jugée par `highlights-clipped-share` (style, avertissement). Les autres reflets (globe) restent strictement dans la boîte, comme avant.
    const frame = (p: (typeof placed)[number]) => { const m = toDrawn({ x: p.cx, y: p.cy }); const h = turnJac ? turnedHalfExtents(p.rx, p.ry, turnJac) : { rx: p.rx, ry: p.ry }; return { m, h }; };   // centre et demi-axes de l'ellipse comprimée, comme dessinée
    const bad = placed.filter((p) => {
      const { m, h } = frame(p);
      if (p.item.confine === 'iris') return false;
      return m.x - h.rx < g.bbox.x - 1e-6 || m.x + h.rx > g.bbox.x + g.bbox.w + 1e-6 || m.y - h.ry < g.bbox.y - 1e-6 || m.y + h.ry > g.bbox.y + g.bbox.h + 1e-6;
    }).length;
    out.push(check('geometry', 'highlights-confined', '==', bad, 0, 'un reflet sort de la boîte de l’ouverture'));
    const clipped = Math.max(0, ...placed.filter((p) => p.item.confine === 'iris').map((p) => { const { m, h } = frame(p); const over = Math.max(0, g.bbox.y - (m.y - h.ry)) + Math.max(0, (m.y + h.ry) - (g.bbox.y + g.bbox.h)); return over / Math.max(1e-9, 2 * h.ry); }));
    if (clipped > 0) out.push(check('style', 'highlights-clipped-share', '<=', clipped, 0.5, 'plus de la moitié de la hauteur d’un reflet d’iris est rognée par les paupières (reflet réduit à une tranche)', 'warn'));
    const sec = placed.find((p) => p.item.role === 'secondary' && p.item.anchor === 'light');   // passe 23 : reflet secondaire (liste) hors de la pupille, côté opposé à la source
    if (sec) out.push(...checkSecondaryHighlight(eye, { x: sec.cx - c.x, y: sec.cy - c.y }, Math.max(sec.rx, sec.ry), halfVectorXY(L), irisRx, irisRy, withAutoLod(eye, 1, apparentWidthRatio(g0, turned)).eyePx / eye.shape.width));
  }
  if (eye.microdetail?.vessels) {
    const vs = scleraVessels(g, c, irisRx, irisRy, eye.microdetail.vessels, eye.seed, microLod(lodEye.microdetail?.lod.eyePixels ?? null));
    const inIris = vs.flatMap((v) => v.pts).filter((p) => Math.hypot((p.x - c.x) / irisRx, (p.y - c.y) / irisRy) < 1).length;
    out.push(check('geometry', 'vessels-outside-iris', '==', inIris, 0, 'des vaisseaux traversent l’iris'));
  }
  out.push(...checkPupilFollow(raw, eye, irisRx));   // passe 43 : suivi de la pupille (iris.pupilFollow) : géométrie, anatomie, style
  out.push(...checkPupil47(eye, g, poly, eye.lids.thickness * eye.shape.height, irisRx, irisRy));   // passe 47 : silhouette / profondeur de la pupille, caroncule inclinée
  out.push(...verifyEyeRelations(raw));   // passe 55 : graphe des relations entre composants (spec § 9)
  out.push(...checkIris48(eye, irisRx, withAutoLod(eye, 1, apparentWidthRatio(g0, turned)).eyePx / eye.shape.width));   // passe 48 : iris-fleur, trame de points
  out.push(...checkIris49(eye, irisRx, withAutoLod(eye, 1, apparentWidthRatio(g0, turned)).eyePx / eye.shape.width));   // passe 49 : emblème soleil / lune
  out.push(...checkPupil49(eye, irisRx, irisRy));   // passe 49 : pupilles multiples organiques
  out.push(...checkScleraTexture(eye, g, c, irisRx, irisRy));
  out.push(...checkRichVariation(eye, effectivePupilSize(eye.pupil)));   // passe 46 : leviers du mode 'rich' (réponse pupillaire, cils du bas, reflets, ombre)
  out.push(...checkFeatureVariation(eye, irisRx, irisRx * eye.pupil.size));   // passe 45 : variation couplée (décentrage nasal, cohérence usure / humidité, fini) : geometry / anatomy / style   // passe 42 : texture de la sclère (07I) : géométrie, anatomie, style
  if (turned) out.push(check('geometry', 'eye-facing-camera', '>=', turned.facing, 0.05, 'l’œil est passé derrière le crâne (rotation trop forte pour sa position)'));

  out.push(...checkEyeCornea(raw, eye, g0, light.intensity)); // cornée (réfraction) et bords palpébraux irréguliers : geometry / anatomy / style (eye-cornea.ts)
  out.push(...checkIrisFibres(eye)); // passe 36 : ramifications et relief des fibres d'iris (eye-iris-fibres.ts)
  out.push(...checkEyeEnvelope(g0, eye.shape.style, irisRy)); // enveloppe vs références mesurées (geometry / anatomy / style)
  out.push(...checkShapeFamily(eye, g0, irisCenter(eye, g0), irisRx, irisRy)); // passe 51 : familles de formes tracées (eye-shape51.ts)
  const lashTh = eye.lids.thickness * eye.shape.height;
  const lashCheck = checkEyeLashes(eye, g, lashTh, eyeLashSet(lodEye, g, lashTh, edges, turned?.jac ?? null), fr?.upper ?? ((t) => upperFrame(g, t)), fr?.lower ?? ((t) => lowerFrame(g, t)), poly); // cils : géométrie / anatomie / style (eye-lashes.ts)
  out.push(...lashCheck.checks);
  if (eye.iris.detail?.motifs?.length) out.push(...checkMotifs50(eye));   // passe 50 : motifs d’iris
  out.push(...checkIrisPaint(eye));   // passe 53 : fond peint, mèches, grain (eye-iris-paint.ts)
  out.push(...checkIrisArt(eye));   // passe 54 : géométrie des motifs, reflets, couverture (règles absolues ; le budget par famille se teste avec la famille d'origine)
  out.push(...checkPass52(eye));   // passe 52 : habillage et contour d’iris
  out.push(...checkCanthusLines(lodEye, g, lashTh, poly, isFlat(lodEye))); // plis des canthi (07G) : géométrie, anatomie, style
  {   // passe 25 : paupière inférieure (01C / 01F), plica semilunaris (02D), projection cornéenne (03G) — mêmes fonctions que le rendu, sur le bord réellement dessiné
    const ppu = withAutoLod(eye, 1, apparentWidthRatio(g0, turned)).eyePx / eye.shape.width;
    out.push(...checkLowerLid(eye, g, poly, fr ?? undefined, ppu, isFlat(lodEye)), ...checkPlica(eye, g, poly, fr ?? undefined, ppu), ...checkCorneaProjection(eye, irisRx, isFlat(lodEye)));
    out.push(...checkEyeSkinSurface(eye, g, poly, c, irisRx, irisRy, halfVectorXY(toLocal(rotateLightForHeadTurn(light, ht.yawDeg, ht.pitchDeg), eye.transform.rotationDeg)), ppu));   // passe 28 : limbe 03C, surface cornéenne 03E, contact des paupières 03H, microrelief 07D
    out.push(...checkLidTension(eye, g, poly, fr ?? undefined, ppu), ...checkCreaseAndEdges(eye, g, edges, ppu, isFlat(lodEye)), ...checkPeriocular(eye, g, poly, fr ?? undefined, ppu, isFlat(lodEye)), ...checkCanthiAndFold(eye, g, poly, fr ?? undefined, ppu, isFlat(lodEye)), ...checkLids48(eye, g, poly, edges?.upper, eye.lids.thickness * eye.shape.height, ppu));   // passe 48 : bord supérieur pointu au canthus interne, tarse renflé ; passe 29 : tension, bords, pli partiel, périoculaire, canthi, épicanthus
    out.push(...checkCompression(eye, g, poly, fr ?? undefined, edges, ppu), ...checkOrbit(eye, g, poly, isFlat(lodEye)), ...checkMargin(eye, g, poly, fr ?? undefined, isFlat(lodEye), ppu), ...checkInnerVisibility(eye), ...checkOrbitTone(eye, g, poly), ...checkAnatomy40(eye, g, poly, fr ?? undefined), ...checkIrisConstellation(eye));   // passe 30 : compression des paupières, orbite anatomique, visibilité du canthus interne
  }
  out.push(...checkEyeAppearance(raw, irisRx, g.hEff, withAutoLod(eye, 1, apparentWidthRatio(g0, turned)).eyePx / eye.shape.width, light.intensity)); // leviers d'apparence (passe 20) : bande, ombre portée, reflets, opacité
  out.push(...checkEyeClearance(raw, eye, rotateLightForHeadTurn(light, ht.yawDeg, ht.pitchDeg), g.hEff, withAutoLod(eye, 1, apparentWidthRatio(g0, turned)).eyePx / eye.shape.width)); // passe 21 : reflet hors de la pupille non ronde, pli cel lisible

  // ---- anatomy -----------------------------------------------------------------------------------------------
  const irisToOpening = (2 * irisRx) / (g.bbox.w || 1);
  out.push(check('anatomy', 'iris-to-opening-width', '>=', irisToOpening, 0.22, 'iris très petit devant l’ouverture', 'warn'));
  out.push(check('anatomy', 'iris-to-opening-width-max', '<=', irisToOpening, 0.95, 'iris plus large que l’ouverture (style non réaliste)', 'warn'));
  const pupilToIris = pc.contours.length === 1 ? Math.max(...pc.contours[0]!.map((p) => Math.hypot(p.x / irisRx, p.y / irisRy))) : worst;
  out.push(check('anatomy', 'pupil-to-iris', '<=', pupilToIris, 0.8, 'pupille dilatée au-delà de 80 % du rayon de l’iris', 'warn'));
  out.push(check('anatomy', 'iris-aspect', '<=', eye.iris.aspect, 1.35, 'iris trop allongé verticalement', 'warn'));
  out.push(check('anatomy', 'iris-visible-fraction', '>=', irisVisible, 0.5, 'plus de la moitié de l’iris est cachée par les paupières', 'warn'));
  out.push(check('anatomy', 'iris-center-in-opening', '==', Number(pointInPolygon(c, poly)), 1, 'le centre de l’iris est hors de l’ouverture (regard impossible)'));
  const refl = eye.highlights.list.filter((h) => h.kind === 'reflection' && h.anchor === 'light' && h.role === 'primary');
  if (refl.length) {
    const L = toLocal(rotateLightForHeadTurn(light, ht.yawDeg, ht.pitchDeg), eye.transform.rotationDeg);
    const half = halfVectorXY(L);
    const [p] = placeHighlights(refl, { c, irisRx, irisRy, half, bbox: g.bbox, keepOut: pupilKeepOut(eye, irisRx, irisRy) });
    const dot = p ? (p.cx - c.x) * half.x + (p.cy - c.y) * half.y : 0;
    out.push(check('anatomy', 'reflection-faces-light', '>=', dot, 0, 'le reflet physique est du côté opposé à la lumière'));
  }

  // ---- style -------------------------------------------------------------------------------------------------
  const filters = (svg.match(/<filter /g) ?? []).length;
  const svgCost = svgCostMs(svgFeatures(svg));
  const svgBytes = svg.length;
  out.push(check('style', 'filter-budget', '<=', filters, 14, 'trop de filtres SVG (coût de rastérisation)', 'warn'));
  out.push(check('style', 'svg-cost', '<=', svgCost, SVG_COST_MAX_MS, 'coût de rastérisation prédit trop élevé (applications de filtre surtout ; modèle mesuré, voir eye-cost.ts)', 'warn'));
  const irisBase = dominantColor(eye.iris.material.base);
  const scl = dominantColor(eye.sclera.base);
  out.push(check('style', 'iris-sclera-contrast', '>=', Math.abs(lum(scl) - lum(irisBase)), 0.1, 'iris et sclère trop proches en luminance', 'warn'));
  const pupilFill = eye.pupil.fill.type === 'solid' ? eye.pupil.fill.color : dominantColor(eye.pupil.fill);
  if (!pupilOccludedByStar(eye)) out.push(check('style', 'pupil-darker-than-iris', '>=', lum(irisBase) - lum(pupilFill), 0.02, 'pupille plus claire que l’iris (non évaluée si une étoile centrée la noie : réfs 04 / 10a / 10b)', 'warn'));

  const r = report(out);
  return { ...r, metrics: { openingArea, irisToOpeningWidth: irisToOpening, pupilToIris, irisVisible, filters, svgBytes, lashes: lashCheck.metrics } };
}
