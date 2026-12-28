import { darken, lighten } from '../../core/color';
import { caruncleOf, edgeFrames, edgePolygon, foldGeometry, innerLakeOf, outerCornerOf, innerVisibility, plicaOf, type EdgeIrregularity, type OpeningGeometry, type FoldGeometry, type TurnedOpening, type Vec } from '../../geometry/eye';
import { direction2D, halfVectorXY, type LightVector } from '../../lighting/light';
import { foreshortenTransform, gazeOf } from '../../lighting/gaze3d';
import { compileSurface, gradientStop as stop, type Surface } from '../../materials';
import { renderPupil } from './pupil';
import { castShade } from './lid-paint';
import { rosetteOutline } from './iris-motifs';
import { irisFrame } from './iris-strands';
import { inkMixOf } from '../../geometry/eye/envelope-ink';
import { caruncleBodyOf, caruncleTipX } from '../../geometry/eye/caruncle-body';
import { renderCaruncle } from './caruncle-render';
import { renderIrisDetail } from './iris-detail';
import { renderHighlights } from './highlights-render';
import { renderIrisLayers } from './iris-layers-render';
import { renderChroma } from './iris-paint';
import { renderMicrodetail } from './micro-render';
import { flatSurface, hasCastShadow, isFlat } from './flat-finish';
import { corneaProjection, limbalHaze } from './cornea';
import { softShadow } from './soft-shadow';
import { openingPolygon, isIdentityJac } from '../../geometry/eye';
import type { EyeLook } from './look';
import { compileEffects } from '../../appearance';
import type { EyeSpec } from '../../schema';
import { el, num, urlRef } from '../../core/svg';
import { NEUTRAL_LEVERS, bandWidth, type EyeLevers } from './appearance-levers';
import { P, highlightOffsets, irisFibers, limbalRing, openingPath, polygonPath, pupilRadii, smoothClosed, smoothThrough } from './helpers';

export interface GlobeInner {
  readonly defs: string[];
  readonly inner: string[];
  /** Transmis à `renderLidsAndFold` : la même géométrie de pli ne doit être calculée qu'une fois. */
  readonly fold: FoldGeometry | null;
}

/**
 * Tout ce qui se dessine À L'INTÉRIEUR du clip de l'ouverture palpébrale : iris, pupille (pupil.ts),
 * rotation 3D du globe, caroncule, ligne humide, ombre des paupières, vignettage, reflets « anime »,
 * et la peau du pli épicanthique qui recouvre le canthus interne.
 */
/** Matrice 4x5 de saturation `k` (poids de luminance de la spécification SVG). `type="saturate"` est borné à 1 par resvg : seule la matrice explicite sature au-delà. */
export function saturationMatrix(k: number): string {
  const r = 0.213, g = 0.715, b = 0.072;
  return [r + (1 - r) * k, g - g * k, b - b * k, 0, 0, r - r * k, g + (1 - g) * k, b - b * k, 0, 0, r - r * k, g - g * k, b + (1 - b) * k, 0, 0, 0, 0, 0, 1, 0].map((v) => num(v)).join(' ');
}

/** Courbe de la luminosité des demi-teintes (`iris.lift`) : identité sous 0,35 (les noirs de l'iris ne bougent pas : la part sombre est mesurée à L < 50 / 255) et en 1 (les blancs), bosse sinusoïdale entre les deux, 9 points. */
export const liftTable = (lift: number): string => Array.from({ length: 9 }, (_, i) => { const x = i / 8; const t = Math.min(1, Math.max(0, (x - 0.35) / 0.65)); return Math.min(1, x + 0.4 * lift * Math.sin(Math.PI * t)).toFixed(4); }).join(' ');

/** Profondeur de l'ombre portée du fini `cel`, en fraction de la hauteur effective de l'ouverture (l'ombre douce du fini `shaded` : 0,2). Choisie pour que le croissant atteigne l'iris (réf. 01 : l'ombre couvre ≈ la moitié de l'iris au centre) ; ESTIMÉE, non ajustée à une mesure de l'ouverture de la réf. */
export const CEL_SHADOW_DEPTH = 0.45;

export function renderGlobeInner(
  eye: EyeSpec,
  g: OpeningGeometry,
  c: Vec,
  L: LightVector,
  rot: number,
  worldLight: LightVector,
  skin: string,
  id: string,
  irisRx: number,
  irisRy: number,
  turn: TurnedOpening | null = null,
  look: EyeLook | null = null,
  /** Pixels finaux par unité locale de l'œil (LOD automatique, `geometry/eye/lod.ts`) ; `null` = pleine précision. */
  pxPerUnit: number | null = null,
  /** EYE-07E : bords irréguliers (même tracé que le clip) ; la caroncule, la ligne humide, le liseré et l'ombre des paupières les suivent. `null` = enveloppe. */
  edges: EdgeIrregularity | null = null,
  /** Passe 20 : leviers d'apparence lus sur l'œil BRUT (reflets, ombre portée, bande de lumière) — voir `appearance-levers.ts`. Neutres par défaut. */
  levers: EyeLevers = NEUTRAL_LEVERS,
): GlobeInner {
  const defs: string[] = [];
  const inner: string[] = [];

  // Iris (matériau partagé)
  const irisSurface: Surface = {
    bbox: { x: c.x - irisRx, y: c.y - irisRy, w: 2 * irisRx, h: 2 * irisRy },
    curvature: 'sphere',
    draw: (a) => el('ellipse', { cx: c.x, cy: c.y, rx: irisRx, ry: irisRy, ...a }),
  };
  const flat = isFlat(eye);
  const iris = flat ? flatSurface(`${id}-iris`, irisSurface, eye.iris.material.base) : compileSurface(`${id}-iris`, irisSurface, eye.iris.material, L, rot);
  defs.push(...iris.defs);
  // Couches de couleur (EYE-04) : sous les fibres, pour que la texture radiale reste lisible par-dessus.
  const layers = renderIrisLayers(eye, c, irisRx, irisRy, id);
  defs.push(...layers.defs);
  const chroma = eye.iris.chroma ? renderChroma(eye.iris.chroma, c, irisRx, irisRy, id, defs) : '';
  const irisGroup: string[] = [iris.markup, ...(chroma ? [chroma] : []), ...layers.markup, irisFibers(eye, c, irisRx, irisRy)];

  // Anneau limbique
  const ring = limbalRing(eye, c, irisRx, irisRy);
  if (ring) irisGroup.push(ring);

  // Iris détaillé (opt-in : vide si `iris.detail` est null) — couches sous la pupille, voir iris-detail.ts.
  const detail = renderIrisDetail(eye, c, irisRx, irisRy, id, pxPerUnit, direction2D(L));
  defs.push(...detail.defs);
  irisGroup.push(...detail.markup);

  // Lueur de transillumination : côté de l'iris OPPOSÉ à la lumière.
  if (eye.iris.glow && eye.iris.glow.strength > 0) {
    const d = direction2D(L);
    const { color, strength } = eye.iris.glow;
    defs.push(
      el(
        'linearGradient',
        { id: `${id}-glow`, x1: 0.5 + d.x * 0.5, y1: 0.5 + d.y * 0.5, x2: 0.5 - d.x * 0.5, y2: 0.5 - d.y * 0.5 },
        [stop(0, color, 0), stop(0.45, color, 0), stop(1, color, 0.9 * strength)],
      ),
    );
    irisGroup.push(el('ellipse', { cx: c.x, cy: c.y, rx: irisRx, ry: irisRy, fill: urlRef(`${id}-glow`) }));
  }

  // Bande de lumière (`appearance.shading.highlightBand`, passe 20) : croissant du côté de la lumière, aplat à bord dur, borné à l'iris (marge de 7 % du rayon) par clip ; la pupille se peint par-dessus.
  // Même repère et même sens que la lueur (`direction2D(L)` pointe vers la lumière) ; largeur = 0,32 × valeur × rayon, jamais moins d'un demi-pixel de large (sinon : orphelin).
  if (levers.highlightBand > 0) {
    const d = direction2D(L); const w = bandWidth(levers.highlightBand, irisRx, pxPerUnit, pupilRadii(eye, irisRx, irisRy).rx / irisRx); const bid = `${id}-band`;   // passe 24 : relevée à `BAND_READABLE_PX` sur les petits iris
    defs.push(el('clipPath', { id: bid }, [el('ellipse', { cx: c.x, cy: c.y, rx: irisRx * 0.93, ry: irisRy * 0.93 })]));   // 7 % de marge : l'anneau limbique garde le contour de l'iris lisible contre la sclère
    const bx = irisRx * 1.05, by = irisRy * 1.05;   // boîte de l'iris seulement : un rectangle plus grand agrandit la boîte englobante du filtre qui enveloppe l'iris (rendu corrompu sur l'œil de galerie 9)
    // Trou = MÊME ellipse que le clip (93 % du rayon), décalée de w·R : l'épaisseur du croissant du côté de la lumière vaut alors exactement w·R (un trou à 100 % du rayon laissait
    // un croissant VIDE pour toute valeur < 0,22 : zone morte, paramètre orphelin en bas de plage). Quatre quarts d'arc : drapeaux non ambigus (précaution, jamais cause du défaut).
    const hx = c.x - d.x * w * irisRx, hy = c.y - d.y * w * irisRy; const hrx = irisRx * 0.93, hry = irisRy * 0.93; const A = `A${num(hrx)} ${num(hry)} 0 0 1`;
    irisGroup.push(el('g', { 'clip-path': urlRef(bid) }, [el('path', {
      d: `M${num(c.x - bx)} ${num(c.y - by)}H${num(c.x + bx)}V${num(c.y + by)}H${num(c.x - bx)}ZM${num(hx + hrx)} ${num(hy)}${A} ${num(hx)} ${num(hy + hry)}${A} ${num(hx - hrx)} ${num(hy)}${A} ${num(hx)} ${num(hy - hry)}${A} ${num(hx + hrx)} ${num(hy)}Z`,
      'fill-rule': 'evenodd', fill: lighten(worldLight.color, 0.2), 'fill-opacity': flat ? 0.62 : 0.45,
    })]));
  }

  // Pupille (voir pupil.ts : visible/invisible, remplissage ColorSource, contours concentriques).
  const pr = pupilRadii(eye, irisRx, irisRy);
  const pupil = renderPupil(eye.pupil, c.x, c.y, pr.rx, pr.ry, id, { irisRx, irisRy, size: eye.pupil.size, seed: eye.seed });
  defs.push(...pupil.defs);
  irisGroup.push(...pupil.markup);

  // Passe 52 — CONTOUR FESTONNÉ (`iris.contour`) : tout le disque (matière, couches, détail, pupille) est découpé par la même courbe que la rosace des motifs,
  // puis son liseré est tracé ; la pupille et les effets appliqués ensuite restent à l'intérieur.
  const scallop = eye.iris.contour;
  if (scallop) {
    const pts = rosetteOutline(irisFrame(c, irisRx, irisRy, pxPerUnit), { kind: 'rosette', petals: scallop.lobes, inner: 1 - scallop.depth, outer: 1, sharp: 0.55, twist: scallop.twist, fill: null, stroke: null, strokeWidth: 0.02, opacity: 1, shade: 0 }, 0);
    const d = `M${pts.map((p) => `${num(p.x)} ${num(p.y)}`).join('L')}Z`;
    defs.push(el('clipPath', { id: `${id}-scallop` }, [el('path', { d })]));
    irisGroup.splice(0, irisGroup.length, el('g', { 'clip-path': urlRef(`${id}-scallop`) }, [...irisGroup]), el('path', { d, fill: 'none', stroke: scallop.rim ?? '#2a2233', 'stroke-width': num(irisRx * 0.055), 'stroke-linejoin': 'round' }));
  }

  // Rotation 3D du globe (yaw/pitch, voir gaze3d.ts) : l'iris, ses fibres, l'anneau limbique, la
  // lueur et la pupille se compressent ensemble le long de l'axe de bascule, comme un disque physique
  // vu de plus en plus de profil. Identité quand le regard est de face.
  const gazeT = foreshortenTransform(c.x, c.y, gazeOf(eye));
  // Microdétails (EYE-07) : la sclère (dessous) précède l'iris, le film lacrymal et l'occlusion (dessus) le recouvrent.
  const micro = renderMicrodetail(eye, g, c, L, irisRx, irisRy, id);
  defs.push(...micro.defs);
  inner.push(...micro.under);
  // Ombre portée TEINTÉE (`lids.paint.cast`, passe 52) : sur la sclère avant l'iris, puis sur l'iris après lui (lid-paint.ts).
  const tint = castShade(eye, g, id, { cx: c.x, cy: c.y, rx: irisRx, ry: irisRy }, levers.castShadow);
  defs.push(...tint.defs);
  inner.push(...tint.under);
  // Rotation 3D de la tête (modèle sphère) : l'iris suit la matrice locale de la projection au centre de l'œil (compression propre à sa position).
  const isId = !turn || isIdentityJac(turn.jac);
  const turnT = turn && !isId ? `translate(${num(c.x)} ${num(c.y)}) matrix(${num(turn.jac.a)} ${num(turn.jac.c)} ${num(turn.jac.b)} ${num(turn.jac.d)} 0 0) translate(${num(-c.x)} ${num(-c.y)})` : '';
  // Effets du moteur d'apparence (réfraction, grain, glow, bloom, émission) sur le seul disque de l'iris.
  const fx = look ? compileEffects(`${id}-iris`, look.spec, look.iris, { x: c.x - irisRx - look.reach, y: c.y - irisRy - look.reach, w: 2 * (irisRx + look.reach), h: 2 * (irisRy + look.reach) }) : null;
  if (fx) defs.push(...fx.defs);
  const irisAttrs: Record<string, string> = fx?.filter ? { filter: fx.filter } : {};
  // Vibrance et luminosité des demi-teintes (opt-in, un seul filtre) : saturation puis gamma du disque de l'iris, pupille et reflets exclus (la pupille est remise par-dessus, voir ci-dessous).
  const vib = eye.iris.vibrance ?? 0; const lift = eye.iris.lift ?? 0;
  if (vib > 0 || lift > 0) {
    const vid = `${id}-vib`; const pad = 2; const prims: string[] = [];
    if (vib > 0) prims.push(el('feColorMatrix', { type: 'matrix', values: saturationMatrix(1 + 1.6 * vib), result: 'sat' }));
    if (lift > 0) { const tv = liftTable(lift); const fn = { type: 'table', tableValues: tv }; prims.push(el('feComponentTransfer', {}, [el('feFuncR', fn), el('feFuncG', fn), el('feFuncB', fn)])); }
    defs.push(el('filter', { id: vid, filterUnits: 'userSpaceOnUse', x: c.x - irisRx - pad, y: c.y - irisRy - pad, width: 2 * (irisRx + pad), height: 2 * (irisRy + pad), 'color-interpolation-filters': 'sRGB' }, prims));
    irisGroup.splice(0, irisGroup.length - pupil.markup.length, el('g', { filter: urlRef(vid) }, irisGroup.slice(0, irisGroup.length - pupil.markup.length)));
  }
  // EYE-03F : halo cornéoscléral (opt-in) — suit le regard et la rotation de tête comme l'iris, passe DERRIÈRE lui.
  const haze = limbalHaze(eye, c, irisRx, irisRy, id, defs);
  const withGaze = (n: string): string => (gazeT ? el('g', { transform: gazeT }, [n]) : n);
  if (haze) inner.push(turnT ? el('g', { transform: turnT }, [withGaze(haze)]) : withGaze(haze));
  // EYE-03G : projection du dôme cornéen (croissants clair / sombre au limbe), même enveloppe que le halo ; dessiné AVANT l'iris, qui en recouvre la partie interne (le bord translucide de l'iris en laisse paraître jusqu'à ~10 % du rayon, mesuré).
  const projection = corneaProjection(eye, c, irisRx, irisRy, L, id, defs);
  if (projection) inner.push(turnT ? el('g', { transform: turnT }, [withGaze(projection)]) : withGaze(projection));
  const irisNode = gazeT ? el('g', { transform: gazeT, ...irisAttrs }, irisGroup) : el('g', irisAttrs, irisGroup);
  inner.push(turnT ? el('g', { transform: turnT }, [irisNode]) : irisNode);
  inner.push(...micro.over);
  inner.push(...tint.over);

  // EYE-02A (passe 29) : profondeur du canthus interne — ombre du lac lacrymal, sous la plica et la caroncule (0 = aucun octet de plus ; fini plat : aucun dégradé).
  const anchorPos = eye.canthi.inner.position;
  const lake = flat ? null : innerLakeOf(g, eye.canthi.inner.depth, edges ? edgeFrames(g, edges) : undefined, anchorPos);
  if (lake) {
    defs.push(el('radialGradient', { id: `${id}-lake` }, [stop(0, darken(skin, 0.8), 0.7 * eye.canthi.inner.depth), stop(1, darken(skin, 0.8), 0)]));
    inner.push(el('ellipse', { id: `${id}-lake-el`, cx: lake.cx, cy: lake.cy, rx: lake.rx, ry: lake.ry, fill: urlRef(`${id}-lake`) }));
  }
  const innerStart = inner.length;   // passe 30 : tout ce qui suit (plica, caroncule, relief) forme le canthus interne visible
  // EYE-02D : plica semilunaris — croissant latéral à la caroncule, dessiné AVANT elle (la caroncule recouvre son bord concave).
  const frames0 = edges ? edgeFrames(g, edges) : undefined; const car = caruncleOf(g, eye.canthi.inner.caruncle, frames0, anchorPos); const poly = edges ? edgePolygon(edges) : openingPolygon(g);
  const tipX = caruncleTipX(g, car, poly, caruncleOf(g, eye.canthi.inner.caruncle, frames0, 0), eye.canthi.inner.tilt);   // passe 41 (47 : le bout libre suit l'inclinaison) : la plica s'accroche au bout libre du corps
  const plica = eye.canthi.inner.plica ? plicaOf(g, eye.canthi.inner.plica, eye.canthi.inner.caruncle, frames0, anchorPos, tipX ?? undefined, poly) : null;
  if (plica) {
    const tint = lighten(eye.canthi.inner.color, 0.22); const pa = flat ? 1 : +(0.35 + 0.5 * eye.canthi.inner.plica!.amount).toFixed(3);
    inner.push(el('path', { id: `${id}-plica`, d: smoothClosed(plica.outline), fill: tint, 'fill-opacity': pa }));
    if (!flat) inner.push(el('path', { d: `M${P(plica.outline[0]!)}${smoothThrough(plica.outline.slice(0, 11))}`, fill: 'none', stroke: darken(eye.canthi.inner.color, 0.3), 'stroke-opacity': +(0.3 * eye.canthi.inner.plica!.amount).toFixed(3), 'stroke-width': g.h * 0.008, 'stroke-linecap': 'round' }));
  }

  // Caroncule lacrymale (canthus interne) — passe 40 : corps adossé au canthus (caruncle-render.ts), plus un disque posé dans le coin.
  if (car) {
    const cr = renderCaruncle({ id, body: caruncleBodyOf(g, car, poly, caruncleOf(g, eye.canthi.inner.caruncle, edges ? edgeFrames(g, edges) : undefined, 0), eye.canthi.inner.tilt), color: eye.canthi.inner.color, relief: eye.canthi.inner.relief, flat, half: halfVectorXY(L) });
    defs.push(...cr.defs); inner.push(...cr.nodes);
  }
  // EYE-02A (passe 30) : visibilité propre du canthus interne (caroncule + plica), couplée au pli épicanthique ; `null` = aucun octet de plus.
  const innerVis = innerVisibility(eye);
  if (innerVis !== null && inner.length > innerStart) inner.push(el('g', { id: `${id}-inner-canthus`, opacity: +innerVis.toFixed(3) }, inner.splice(innerStart)));

  // EYE-02B (passe 29) : visibilité du canthus externe — ombre de la commissure latérale (0 = aucun octet de plus ; fini plat : aucun dégradé).
  const corner = flat ? null : outerCornerOf(g, eye.canthi.outer.visibility, edges ? edgeFrames(g, edges) : undefined);
  if (corner) {
    defs.push(el('radialGradient', { id: `${id}-outer-corner` }, [stop(0, darken(skin, 0.8), 0.6 * eye.canthi.outer.visibility), stop(1, darken(skin, 0.8), 0)]));
    inner.push(el('ellipse', { id: `${id}-outer-corner-el`, cx: corner.cx, cy: corner.cy, rx: corner.rx, ry: corner.ry, fill: urlRef(`${id}-outer-corner`) }));
  }

  // Ligne humide du bord inférieur (remontée de 1,2 % de h, comme sur l'enveloppe ; sur le tracé perturbé si le bord est irrégulier)
  const up = (p: Vec): Vec => ({ x: p.x, y: p.y - g.h * 0.012 });
  if (eye.lids.waterline > 0.01) {
    inner.push(
      el('path', {
        d: edges
          ? `M${P(up(edges.lower[0]!))}${smoothThrough(edges.lower.map(up))}`
          : `M${P({ x: g.po.x, y: g.po.y - g.h * 0.012 })}C${P({ x: g.l1.x, y: g.l1.y - g.h * 0.012 })} ${P({ x: g.l2.x, y: g.l2.y - g.h * 0.012 })} ${P({ x: g.pi.x, y: g.pi.y - g.h * 0.012 })}`,
        fill: 'none',
        stroke: lighten(eye.canthi.inner.color, 0.3),
        'stroke-opacity': 0.55 * eye.lids.waterline,
        'stroke-width': g.h * 0.014,
        'stroke-linecap': 'round',
      }),
    );
  }

  // Lumière de contour (appearance.light.rim) : liseré fin le long du bord inférieur, du côté opposé à l'ombre des paupières.
  // Passe 39 : jamais sur un fini plat / cel (liseré translucide) ; le fini `cel` ne conserve de l'apparence que la teinte d'ombre (`flattenEye`).
  if (look && look.spec.light.rimStrength > 0 && !isFlat(eye)) {
    inner.push(el('path', { d: edges ? `M${P(edges.lower[0]!)}${smoothThrough(edges.lower)}` : `M${P(g.po)}C${P(g.l1)} ${P(g.l2)} ${P(g.pi)}`, fill: 'none', stroke: look.skin.rim, 'stroke-opacity': look.spec.light.rimStrength * 0.55, 'stroke-width': g.h * 0.01, 'stroke-linecap': 'round' }));
  }

  // Ombre portée des paupières : le contour de l'ouverture décalé À L'OPPOSÉ de la lumière ;
  // la partie de l'ouverture réelle non couverte par la copie décalée est le croissant d'ombre.
  const dist = g.hEff * 0.2 * (1 + 0.5 * levers.castShadow);   // passe 20 : `appearance.shading.castShadow` : profondeur ×(1 + 0,5 × valeur), opacité ×(1 + 0,5 × valeur) (0 = inchangée)
  const margin = Math.max(g.bbox.w, g.bbox.h) * 0.25;
  const b = g.bbox;
  const outer = `M${num(b.x - margin)} ${num(b.y - margin)}H${num(b.x + b.w + margin)}V${num(b.y + b.h + margin)}H${num(b.x - margin)}Z`;
  // Fini « cel » (passe 19) : l'ombre portée est un APLAT à bord dur — le même croissant que l'ombre douce (contour de l'ouverture décalé à l'opposé de la lumière, donc incliné comme
  // la lumière), sans flou ni dégradé : sur un iris et une sclère unis elle fait exactement deux tons, comme la réf. 01 (iris jaune éclairé / orange d'ombre, frontière inclinée).
  // Teinte : celle de l'ombre douce du fini `shaded` (une ombre ASSOMBRIT toujours : peinte de la couleur de la peau, elle éclaircissait les surfaces sombres) ; opacité 0,4 : estimation, non mesurée.
  // Non reproduit de la réf. 01 : le virage chaud de l'ombre (jaune → orange) et la frontière dentelée.
  const tinted = tint.under.length > 0;
  if (flat && !tinted && hasCastShadow(eye)) {
    const celDist = g.hEff * CEL_SHADOW_DEPTH * (1 + 0.5 * levers.castShadow); const sdx = -L.x * celDist; const sdy = -L.y * celDist; const away = (p: Vec): Vec => ({ x: p.x + sdx, y: p.y + sdy });
    const shifted = edges ? `M${P(away(edges.upper[0]!))}${smoothThrough(edges.upper.map(away))}${smoothThrough(edges.lower.map(away))}Z` : openingPath(g, sdx, sdy);
    inner.push(el('path', { d: outer + shifted, 'fill-rule': 'evenodd', fill: look ? darken(look.skin.shadow, 0.55) : '#000000', 'fill-opacity': Math.min(0.8, 0.4 * (1 + 0.5 * levers.castShadow)) }));
  }
  // Fini « flat » : ni ombre portée des paupières ni vignettage d'orbite (aplats francs, voir flat-finish.ts).
  if (!flat && !tinted) {
    const shadowColor = look ? darken(look.skin.shadow, 0.55) : '#000000';
    // ombre des paupières : le contour RÉEL de l'ouverture (tracé perturbé si le bord est irrégulier), décalé à l'opposé de la lumière
    const sdx = -L.x * dist; const sdy = -L.y * dist; const away = (p: Vec): Vec => ({ x: p.x + sdx, y: p.y + sdy });
    const shiftedOpening = edges ? `M${P(away(edges.upper[0]!))}${smoothThrough(edges.upper.map(away))}${smoothThrough(edges.lower.map(away))}Z` : openingPath(g, sdx, sdy);
    if (eye.renderQuality === 'reference') {
      defs.push(el('filter', { id: `${id}-lidblur`, x: '-20%', y: '-20%', width: '140%', height: '140%' }, [el('feGaussianBlur', { stdDeviation: g.hEff * 0.035 })]));
      inner.push(el('path', { d: outer + shiftedOpening, 'fill-rule': 'evenodd', fill: shadowColor, 'fill-opacity': Math.min(0.8, 0.38 * (1 + 0.5 * levers.castShadow)), filter: urlRef(`${id}-lidblur`) }));
    } else {
      const sh = softShadow(id, edges ? edgePolygon(edges).map(away) : openingPolygon(g, 48, sdx, sdy), { x: b.x - margin, y: b.y - margin, w: b.w + 2 * margin, h: b.h + 2 * margin }, g.hEff * 0.035, shadowColor, Math.min(0.8, 0.38 * (1 + 0.5 * levers.castShadow)));
      defs.push(...sh.defs);
      inner.push(...sh.markup);
    }

    // Vignettage aux coins (occlusion ambiante de l'orbite). Œil encré (tracé) : les références gardent un blanc franc, sans vignettage.
    if (!inkMixOf(eye.shape)) {
    defs.push(
      el('radialGradient', { id: `${id}-ao`, cx: 0.5, cy: 0.5, r: 0.5 }, [
        stop(0, '#000000', 0),
        stop(0.6, '#000000', 0),
        stop(1, '#000000', 0.22),
      ]),
    );
    inner.push(
      el('ellipse', {
        cx: b.x + b.w / 2,
        cy: b.y + b.h / 2,
        rx: b.w / 2,
        ry: (b.h / 2) * 1.1,
        fill: urlRef(`${id}-ao`),
      }),
    );
    }

  }

  // Teinte des reflets : couleur de la lumière de la scène (cause physique) sauf si l'apparence impose une teinte de reflet.
  const hlColor = look && look.spec.reflection.tint ? look.skin.highlight : worldLight.color;
  // Reflets : liste détaillée (highlights-render.ts) ou, par défaut, les deux reflets « anime » historiques.
  if (eye.highlights.list.length > 0) {
    const hr = renderHighlights(eye, g, c, L, irisRx, irisRy, hlColor, id, levers);
    defs.push(...hr.defs);
    // Modèle sphère : les reflets sont posés dans le repère de l'iris puis suivent la même matrice locale que lui (positions ET formes comprimées).
    inner.push(...(turnT ? [el('g', { transform: turnT }, hr.markup)] : hr.markup));
  } else {
    const off = highlightOffsets(eye, worldLight, levers.reflectionScale);
    const hl = eye.highlights;
    const hlNodes: string[] = [];
    hlNodes.push(
      el('circle', {
        cx: c.x + off.primary.x,
        cy: c.y + off.primary.y,
        r: hl.primary.size * irisRx * levers.reflectionScale,
        fill: hlColor,
        'fill-opacity': Math.min(1, hl.primary.opacity * levers.reflectionGain),
      }),
    );
    if (hl.secondary) {
      hlNodes.push(
        el('circle', {
          cx: c.x + off.secondary.x,
          cy: c.y + off.secondary.y,
          r: hl.secondary.size * irisRx * levers.reflectionScale,
          fill: hlColor,
          'fill-opacity': Math.min(1, hl.secondary.opacity * levers.reflectionGain),
        }),
      );
    }
    inner.push(...(turnT ? [el('g', { transform: turnT }, hlNodes)] : hlNodes));
  }

  // Pli épicanthique : la peau recouvre une partie de la fente (recouvrement limité à l'ouverture)
  const fold = foldGeometry(g, eye.epicanthicFold);
  if (fold) {
    inner.push(el('path', { d: polygonPath(fold.region), fill: skin }));
    // Ombre douce de l'avancée de peau sur le globe, le long de la nouvelle bordure de la fente (absente en fini flat)
    if (!flat) inner.push(
      el('path', {
        d: `M${P(fold.pu)}C${P(fold.c1)} ${P(fold.c2)} ${P(fold.pl)}`,
        fill: 'none',
        stroke: darken(skin, 0.6),
        'stroke-opacity': 0.14 * eye.epicanthicFold.amount,
        'stroke-width': g.h * 0.05,
        'stroke-linecap': 'round',
      }),
    );
  }

  return { defs, inner, fold };
}
