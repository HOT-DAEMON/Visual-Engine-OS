import { mix } from '../../core/color';
import { el, urlRef } from '../../core/svg';
import { compileEffects, toHsl, fromHsl, type ResolvedAppearance } from '../../appearance';
import type { FaceLandmarks } from '../../face';
import { outlinePath } from '../../face/outline';
import { hairGeometry, type HairLock } from '../../face/hair';
import { poseHair, posedOutline, type PosedFace } from '../../face/pose';
import { polyBox, type Poly } from '../../face/poly';
import { direction2D, type LightVector } from '../../lighting/light';
import { skinShadowOpacity, skinShadowShift } from './hair-skin-shadow';
import { compileSurface, resolvePreset, spotGradient, type Surface } from '../../materials';
import type { FaceParams } from '../../schema';
import { hairGloss, hairlineTransition, smoothPath } from './hair-detail';
import { lockMarkup, type LockStyle } from './hair-lock';
import { backMassFill } from './hair-back-fade';
import { backMassColor, hairAppearance, rootColorOf, shellColorOf, tierHueShift } from './hair-look';
import { rootBand } from '../../face/hair/root-band';
import { ringThickness } from '../../face/hair/crown-fill';
import { FADE, FLANK_FADE, HAIRLINE_FADE } from '../../face/hair/comb';
import { polyPath } from './path';
import { profileOf } from '../../face/hair/sim/profiles';
import { sheenBands } from '../../face/hair/sim/sheen';
import { referenceHair } from './hair-reference';
import type { PublishedOrbits } from '../../anatomy/orbit';

export interface HairParts {
  readonly defs: string[];
  /** Queue, chignon, tresses, mèches arrière, masse arrière : dessinés AVANT le cou et la tête. */
  readonly back: string[];
  /** Cuir chevelu, sous-couche, mèches, transition : dessinés APRÈS la tête. */
  readonly front: string[];
  /** Mèches qui passent devant le visage : dessinées APRÈS les yeux (voir `compileHost`). */
  readonly over: string[];
}

/** Sous-couche : matériau « satin » du système partagé (même lumière que la peau) ; « mat » pour la coupe rase (chaume : pas de reflet de plastique, `docs/HAIR-FORM-DOMES.md`). */
function underlayer(id: string, poly: Poly, color: string, L: LightVector, rot: number, preset: 'satin' | 'matte' = 'satin'): { defs: string[]; markup: string; d: string } {
  const d = polyPath(poly);
  const surface: Surface = { bbox: polyBox(poly), curvature: 'sphere', draw: (a) => el('path', { d, ...a }) };
  const out = compileSurface(id, surface, resolvePreset({ preset, color }), L, rot);
  return { defs: out.defs, markup: out.markup, d };
}

/** Rotation de teinte (degrés) d'une couleur : sous-couches d'étage décalées de teinte. */
const hueShift = (c: string, deg: number): string => (deg === 0 ? c : fromHsl({ ...toHsl(c), h: toHsl(c).h + deg }));

/**
 * Chevelure : cuir chevelu visible (raie, éclaircissement) sous des sous-couches d'étage et des mèches dessinées une
 * à une. Toutes les teintes viennent du moteur d'apparence partagé (`hairAppearance`) : ombre, lumière, dégradé racine →
 * pointe, ombrage cel, reflets colorés cohérents avec la couleur, effets (glow, bloom…).
 */
export function renderHair(id: string, p: FaceParams, lm: FaceLandmarks, L: LightVector, rot: number, skinShadow: string, skin: string, posed: PosedFace | null = null, orbits?: PublishedOrbits): HairParts {
  // Restitution fidèle d'une référence extraite (docs/HAIR-REPR.md) : prioritaire quand `hair.reference` est posé ET que la tête est au lacet de la référence ; sinon le rendu historique ci-dessous, inchangé.
  const restituted = referenceHair(id, p, lm, hairAppearance(p.hair), posed, orbits);
  if (restituted) return { defs: restituted.defs, back: restituted.back, front: restituted.front, over: restituted.over };
  const geo0 = hairGeometry(p, lm);
  if (!geo0) return { defs: [], back: [], front: [], over: [] };
  // Pose de la tête : masses, mèches et éléments liés (lisière, raie, zones rasées, ombres, attaches) sont reprojetés par la pose commune (`face/pose/hair-pose.ts`), à lacet nul la géométrie est inchangée (même objet).
  const geo = posed ? poseHair(geo0, posed.skull, posed.yaw, lm.W) : geo0;
  const outline = posed ? posedOutline(lm, posed) : lm.outline;
  const h = p.hair;
  const ra: ResolvedAppearance = hairAppearance(h);
  const ink = h.sim.enabled && h.sim.ink ? '#08080c' : undefined;
  const st: LockStyle = { id: `${id}-hl`, ra, ld: direction2D(L), light: L, W: lm.W, ink };
  const shellColor = shellColorOf(ra), rootColor = rootColorOf(ra, h);
  const defs: string[] = [];
  let k = 0;
  const draw = (l: HairLock, depth: number, cast: boolean): string[] => {
    const m = lockMarkup(l, k++, st, depth, cast);
    defs.push(...m.defs);
    // Mèche de devant dont le côté se détourne (pose de la tête) : fondue dans son ensemble (`HairLock.alpha`).
    return l.alpha !== undefined ? [el('g', { opacity: l.alpha.toFixed(3) }, m.markup)] : m.markup;
  };
  const back: string[] = [];
  if (geo.backBase) {
    // Encre (noir et blanc, explicite) : aplat cerné, voulu. Sinon : dégradé d'opacité, la masse s'estompe sous la mâchoire (voir `hair-back-fade.ts`).
    if (ink) back.push(el('path', { d: smoothPath(geo.backBase), fill: ink, stroke: ink, 'stroke-width': lm.W * 0.0042, 'stroke-linejoin': 'round' }));
    else {
      const f = backMassFill(`${id}-hair-bm`, geo.backBase, lm, backMassColor(ra));
      defs.push(f.def);
      back.push(el('path', { d: smoothPath(geo.backBase), fill: f.fill }));
    }
  }
  for (const l of geo.locks.filter((q) => q.layer === 'back')) back.push(...draw(l, 0.12, false));
  for (const t of geo.ties) back.push(el('ellipse', { cx: t.at.x, cy: t.at.y, rx: t.rx, ry: t.rx * 0.55, fill: mix(ra.base, '#000000', 0.55), stroke: ra.light, 'stroke-width': lm.W * 0.003 }));

  const base = underlayer(`${id}-hair-base`, geo.base[0] as Poly, shellColor, L, rot, h.style === 'buzz' ? 'matte' : 'satin');
  const clipId = `${id}-hair-base-clip`;
  defs.push(...base.defs, el('clipPath', { id: clipId }, [el('path', { d: base.d })]));
  const scalpColor = mix(skin, skinShadow, 0.55);
  const bare: string[] = [];
  if (geo.bare.part) bare.push(el('path', { d: smoothPath(geo.bare.part), fill: scalpColor, opacity: 0.85 }));
  geo.bare.thin.forEach((q, i) => {
    const b = polyBox(q);
    const gid = `${id}-hair-thin${i}`;
    defs.push(spotGradient(gid, scalpColor, 0.35 + 0.5 * h.thinning, 0.55));
    bare.push(el('ellipse', { cx: b.x + b.w / 2, cy: b.y + b.h / 2, rx: b.w / 2, ry: b.h / 2, fill: urlRef(gid) }));
  });
  const frontLocks = geo.locks.filter((q) => q.layer === 'front');
  // Repousse : bande de la couleur de racine au ras du crâne, estompée vers la longueur teinte ; jamais jusqu'au bord de la coque (`root-band.ts`).
  const band = !ink && rootColor !== shellColor && h.rootColor ? rootBand(geo.hairline, geo.bare.part, ringThickness(geo.boundary.skull, geo0.base[0] as Poly), lm.W) : null;
  const roots: string[] = [];
  if (band) {
    const fid = `${id}-hair-root-blur`;
    defs.push(el('filter', { id: fid, x: '-20%', y: '-40%', width: '140%', height: '180%' }, [el('feGaussianBlur', { stdDeviation: band.depth * 0.4 })]));
    const line = `M${band.hairline.map((q) => `${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join('L')}`;
    const strokes = [el('path', { d: line, fill: 'none', stroke: rootColor, 'stroke-width': band.depth * 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })];
    if (band.part) strokes.push(el('path', { d: smoothPath(band.part), fill: rootColor, stroke: rootColor, 'stroke-width': band.depth * 1.1, 'stroke-linejoin': 'round' }));
    roots.push(el('g', { 'clip-path': urlRef(clipId) }, [el('g', { filter: urlRef(fid), opacity: 0.92 }, strokes)]));
  }
  // Dégradé de la coupe rase : voile de peau sur les flancs de la coque, en plus du chaume qui s'y raréfie (`comb.ts`).
  if (h.style === 'buzz' && !ink) {
    const gid = `${id}-hair-fade`, hw = lm.W * 0.5, bb = polyBox(geo.base[0] as Poly), veil = mix(skin, ra.base, 0.35);
    // Abscisse normalisée (x + hw) / 2hw : plein voile de |x|/hw ≥ FADE.to jusqu'au bord, nul sous FADE.from (même rampe que `fadeAt`). Sous pose, chaque borne de la rampe est projetée (même projection que la coque) à l'ordonnée de la tempe.
    const px = (f: number): number => (posed ? posed.skull.projectX(f * hw, lm.hair.templeY, posed.yaw) : f * hw);
    const nx = (f: number): number => Math.min(1, Math.max(0, (px(f) + hw) / (2 * hw)));
    const stops = [[0, FADE.skin], [nx(-FADE.to), FADE.skin], [nx(-FADE.from), 0], [nx(FADE.from), 0], [nx(FADE.to), FADE.skin], [1, FADE.skin]] as const;
    defs.push(el('linearGradient', { id: gid, gradientUnits: 'userSpaceOnUse', x1: -hw, y1: 0, x2: hw, y2: 0 }, stops.map(([o, a]) => el('stop', { offset: o, 'stop-color': veil, 'stop-opacity': a }))));
    roots.push(el('g', { 'clip-path': urlRef(clipId) }, [el('rect', { x: -hw, y: bb.y, width: 2 * hw, height: bb.h, fill: urlRef(gid) })]));
    // Fondu vertical du flanc (`FLANK_FADE`) : de la tempe au bas de l'aile, le voile de peau monte à pleine force.
    const vid = `${id}-hair-flank-fade`, skinVeil = mix(skin, ra.base, 0.06), yT = Math.min(lm.hair.templeY, bb.y + bb.h - 1);
    defs.push(el('linearGradient', { id: vid, gradientUnits: 'userSpaceOnUse', x1: 0, y1: yT, x2: 0, y2: bb.y + bb.h }, [el('stop', { offset: 0, 'stop-color': skinVeil, 'stop-opacity': 0 }), el('stop', { offset: 1, 'stop-color': skinVeil, 'stop-opacity': FLANK_FADE.alpha })]));
    roots.push(el('g', { 'clip-path': urlRef(clipId) }, [el('rect', { x: -hw, y: yT, width: 2 * hw, height: bb.y + bb.h - yT, fill: urlRef(vid) })]));
    // Fondu vers l'implantation (`HAIRLINE_FADE`) : la coque ne s'arrête pas sur une ligne nette, elle se fond dans la peau du front. La ligne lue est la ligne POSÉE (même ligne que la lisière).
    const hid = `${id}-hair-hl-fade`, hline = `M${geo.hairline.map((q) => `${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join('L')}`;
    defs.push(el('filter', { id: hid, x: '-20%', y: '-80%', width: '140%', height: '260%' }, [el('feGaussianBlur', { stdDeviation: lm.H * HAIRLINE_FADE.blur })]));
    roots.push(el('g', { 'clip-path': urlRef(clipId) }, [el('g', { filter: urlRef(hid), opacity: HAIRLINE_FADE.alpha }, [el('path', { d: hline, fill: 'none', stroke: veil, 'stroke-width': lm.H * HAIRLINE_FADE.width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })])]));
  }
  const body: string[] = [ink ? el('path', { d: base.d, fill: ink }) : base.markup, ...roots, el('g', { 'clip-path': urlRef(clipId) }, bare)];
  // Zones rasées : repousse sombre sur la peau (côtés / nuque), sous les mèches.
  for (const q of geo.shaved ?? []) body.unshift(el('path', { d: smoothPath(q), fill: mix(skin, ink ?? ra.base, ink ? 0.42 : 0.55), opacity: 0.9 }));
  const fringeBase = geo.front.slice(1, geo.front.length - frontLocks.length);
  if (fringeBase.length) body.push(el('path', { d: polyPath(...fringeBase), fill: shellColor }));
  // Sous-couches visibles par étage : silhouette plus sombre / décalée de teinte, sous les mèches de l'étage.
  // Une silhouette d'étage englobe la tête : DEVANT la tête elle est rognée par la sous-couche (jamais sur le visage),
  // et une copie est dessinée DERRIÈRE la tête pour la part qui dépasse du crâne.
  const massEl = (m: (typeof geo.tierMasses)[number]): string => el('path', { d: smoothPath(m.poly), fill: hueShift(ra.tone(h.tiers.underTone * Math.min(1, 0.6 + 0.2 * m.tier)), tierHueShift(h, m.tier, ra)), opacity: h.tiers.underVisible });
  if (geo.tierMasses.length) body.push(el('g', { 'clip-path': urlRef(clipId) }, geo.tierMasses.map(massEl)));
  back.unshift(...geo.tierMasses.map(massEl));
  if (geo.simMass) body.push(el('path', { d: smoothPath(geo.simMass), fill: ink ?? ra.tone(-0.42), stroke: ink, 'stroke-width': ink ? lm.W * 0.0042 : undefined, 'stroke-linejoin': 'round' }));
  for (const l of frontLocks) body.push(...draw(l, 0, true));
  // Encre : bandes de brillance continues sur le dessus, rognées par la silhouette réelle des cheveux (sous la limite des sourcils).
  if (ink) {
    const cid = `${id}-hair-sheen`;
    const silh = [...geo.front, ...(geo.simMass ? [geo.simMass] : [])];
    defs.push(el('clipPath', { id: cid }, silh.map((q) => el('path', { d: polyPath(q) }))));
    body.push(el('g', { 'clip-path': urlRef(cid) }, sheenBands(geo, lm, profileOf(h.sim.archetype === 'none' ? 'tousled' : h.sim.archetype)).map((q) => el('path', { d: smoothPath(q), fill: '#ffffff' }))));
  }
  const gloss = ink ? { defs: [] as string[], markup: [] as string[] } : hairGloss(id, geo, p, lm, L, rot, ra);
  defs.push(...gloss.defs);
  body.push(...gloss.markup);
  const box = polyBox(geo.front.flat());
  const pad = lm.W * 0.3;
  const fx = compileEffects(`${id}-hair`, ra.spec, ra, { x: box.x - pad, y: box.y - pad, w: box.w + 2 * pad, h: box.h + 2 * pad });
  defs.push(...fx.defs);
  // Ombres portées des mèches simulées sur la peau : même lumière que le reste (décalage bas-droite), floutées, tronquées au contour du visage.
  const shadows: string[] = [];
  if (geo.skinShadows?.length && h.sim.skinShadow > 0) {
    const cid = `${id}-hair-skin-clip`;
    const fid = `${id}-hair-skin-blur`;
    defs.push(el('clipPath', { id: cid }, [el('path', { d: outlinePath(outline) })]), el('filter', { id: fid, x: '-10%', y: '-10%', width: '120%', height: '120%' }, [el('feGaussianBlur', { stdDeviation: lm.W * 0.006 })]));
    const sh = skinShadowShift(L, lm.W, lm.H); // l'ombre cuite vaut pour la lumière de référence : on la déplace selon la lumière réelle
    shadows.push(el('g', { 'clip-path': urlRef(cid) }, [el('g', { filter: urlRef(fid), opacity: skinShadowOpacity(L, h.sim.skinShadow), ...(Math.abs(sh.x) + Math.abs(sh.y) > 0.05 ? { transform: `translate(${sh.x.toFixed(2)} ${sh.y.toFixed(2)})` } : {}) }, geo.skinShadows.map((q) => el('path', { d: polyPath(q), fill: mix(skin, '#1a0f0a', 0.55) })))]));
  }
  const front: string[] = [...hairlineTransition(geo, p, lm, skinShadow, skin), ...shadows, fx.filter ? el('g', { filter: fx.filter }, body) : body.join('')];
  const over = geo.locks.filter((q) => q.layer === 'over').flatMap((l) => draw(l, 0, false));
  return { defs, back, front, over };
}
