import { flowerBase, flowerOutlines, whorlOutlines } from './eye/iris-flower';
import { beadsOutlines, crescentOutline, motifPupilRho, rosetteOutline } from './eye/iris-motifs';
import { irisFrame } from './eye/iris-strands';
import { irisPupilRho } from '../geometry/eye/pupil-follow';
import { edgeSpecOf } from './eye/lid-edge-render';
import { irisPalette } from './eye/iris-strands';
import { chromaPalette, grainColor, grainPoints } from './eye/iris-paint';
import { ornamentShapes } from '../geometry/eye/ornament';
import type { OrnamentSpec } from '../schema/eye-ornament';
import { lighten } from '../core/color';
import { hostStrokes } from './head-3d-eye-strokes';
import { renderIrisLayers } from './eye/iris-layers-render';
import { constellation } from './eye/iris-constellation';
import { paintShapes } from './svg-paint';
import { mulberry32 } from '../core/prng';
import type { EyeSpec } from '../schema';
import type { HostEyeLook } from '../head-turntable';

/**
 * Passe 48 — `HostEye.look` : ce que le moteur d'œil dessine en plus de l'ouverture, de l'iris et de la pupille, ramené dans le repère unitaire de l'iris pour le peintre par pixel des têtes en rotation
 * (`head-turntable/eye-host-tex.ts`). Mêmes fonctions que le rendu de face (`flowerOutlines`, `flowerBase`, `edgeSpecOf`) : aucune géométrie n'est recopiée. `undefined` quand l'œil n'allume rien de tout cela
 * (le rendu historique de l'hôte reste alors octet pour octet). Reflets : seuls les reflets ronds ou elliptiques ancrés à l'iris passent (un reflet en étoile ou ancré à la lumière reste celui de la face).
 */
export function hostEyeLook(eye: EyeSpec): HostEyeLook | undefined {
  const d = eye.iris.detail; const depth = eye.pupil.depth; const edge = edgeSpecOf(eye);
  const hasDepth = depth.core !== null || depth.rim !== null; const hasEdge = edge.innerClear > 0.005 || edge.tarsalPeak > 0.005;
  const chroma = eye.iris.chroma;
  if (!d?.flower && !d?.filaments?.length && !d?.emblem && !d?.halftone && !d?.motifs?.length && !d?.grain?.length && !d?.ornaments?.length && !d?.constellation && !eye.iris.layers.length && !chroma && !hasDepth && !hasEdge) return undefined;
  const pal = chroma ? chromaPalette(chroma) : irisPalette(eye.iris.material.base); const out: { -readonly [K in keyof HostEyeLook]: HostEyeLook[K] } = {};
  if (d?.flower) { const o = d.flower; const b = flowerBase(o, irisPupilRho(eye.pupil.shape, eye.pupil.size)); out.flower = { petals: flowerOutlines(irisFrame({ x: 0, y: 0 }, 1, 1, null), o, b, eye.seed).map((p) => p.pts), tint: o.tint ?? lighten(pal.light, 0.5), gap: o.gap, reach: Math.max(o.reach, b + 0.12), opacity: o.opacity, core: o.core, coreSize: o.coreSize, ...(o.whorl ? { whorl: { petals: whorlOutlines(irisFrame({ x: 0, y: 0 }, 1, 1, null), o, b, eye.seed).map((p) => p.pts), tint: o.whorl.tint ?? lighten(o.tint ?? lighten(pal.light, 0.5), 0.35), opacity: o.whorl.opacity } } : {}) }; }
  if (d?.motifs?.length) { const rhoP = motifPupilRho(eye.pupil); const f1 = irisFrame({ x: 0, y: 0 }, 1, 1, null); out.motifs = d.motifs.map((m, rank) => m.kind === 'crescent' ? { polys: [crescentOutline(f1, m)], fill: m.fill ?? lighten(pal.light, 0.7), stroke: null, strokeWidth: 0, opacity: m.opacity } : m.kind === 'rosette' ? { polys: [rosetteOutline(f1, m, rhoP)], fill: m.fill ?? (m.stroke ? null : lighten(pal.light, 0.5)), stroke: m.stroke, strokeWidth: m.strokeWidth, opacity: m.opacity } : { polys: beadsOutlines(f1, m, rhoP, eye.seed, rank).map((b) => b.pts), fill: m.fill ?? lighten(pal.light, 0.7), stroke: null, strokeWidth: 0, opacity: m.opacity }); }
  if (d?.halftone) { const o = d.halftone; out.halftone = { pitch: o.pitch, angle: o.angle, size: o.size, falloff: o.falloff, axisDeg: o.axisDeg, shape: o.shape, color: o.color ?? lighten(pal.light, 0.7), opacity: o.opacity }; }
  if (chroma) out.chroma = chroma;
  // Passe 55 : calques et constellation — mêmes fonctions que la face, sur un disque de rayon 1000 centré (l'écrasement vaut alors l'identité). Le halo flou (`glow`) n'est pas porté : sans filtre il deviendrait un aplat.
  if (eye.iris.layers.length) { const r = renderIrisLayers({ ...eye, iris: { ...eye.iris, layers: eye.iris.layers.map((l) => ({ ...l, glow: 0 })) } }, { x: 0, y: 0 }, 1000, 1000, 'h'); out.layers = paintShapes(r.markup, r.defs.filter((q) => q.includes('Gradient'))); }
  if (d?.constellation) { const defs: string[] = []; const m = constellation(irisFrame({ x: 0, y: 0 }, 1000, 1000, null), pal, mulberry32((eye.seed ^ 0x6a09e667) >>> 0), d.constellation, 'h', defs); out.constellation = paintShapes([m], defs); }
  const strokes = hostStrokes(eye); if (strokes.length) out.strokes = strokes;   // passe 54 : mèches et emblème
  const flat = (list: readonly OrnamentSpec[], unit: number): NonNullable<HostEyeLook['ornaments']> => list.flatMap((o, k) => ornamentShapes(o, eye.seed + k * 4099).map((s) => ({ pts: s.pts.map((q) => ({ x: q.x * unit, y: q.y * unit })), color: o.fill ? s.color : (o.stroke ?? s.color), opacity: o.fill ? o.opacity : o.opacity * 0.45 })));
  if (d?.ornaments?.length) out.ornaments = flat(d.ornaments, 1);
  if (d?.grain?.length) { const rhoP = irisPupilRho(eye.pupil.shape, eye.pupil.size); out.grain = d.grain.flatMap((o, k) => grainPoints(o, rhoP, eye.seed + k * 6271).map((g) => ({ x: g.rho * Math.cos(g.a), y: g.rho * Math.sin(g.a), r: g.size, color: grainColor(o, g, chroma, pal), opacity: o.opacity * (1 - 0.35 * o.soft) }))); }
  if (hasDepth) out.depth = { core: depth.core, rim: depth.rim, rimWidth: depth.rimWidth };
  const hl = eye.highlights.list.filter((h) => h.anchor === 'iris' && (h.shape === undefined || h.shape === 'circle' || h.shape === 'ellipse'));
  if (hl.length && (out.flower || out.strokes || out.halftone || out.motifs || out.chroma || out.layers || out.constellation || out.grain || out.ornaments || hasDepth)) out.highlights = hl.map((h) => ({ x: h.x, y: h.y, r: h.size * Math.sqrt(h.aspect), opacity: h.opacity }));
  if (hasEdge) out.edge = { innerClear: edge.innerClear, tarsalPeak: edge.tarsalPeak };
  return out;
}
