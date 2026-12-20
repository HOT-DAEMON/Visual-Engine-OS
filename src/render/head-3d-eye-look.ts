import { flowerBase, flowerOutlines } from './eye/iris-flower';
import { irisFrame } from './eye/iris-strands';
import { irisPupilRho } from '../geometry/eye/pupil-follow';
import { edgeSpecOf } from './eye/lid-edge-render';
import { irisPalette } from './eye/iris-strands';
import { lighten } from '../core/color';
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
  if (!d?.flower && !d?.halftone && !hasDepth && !hasEdge) return undefined;
  const pal = irisPalette(eye.iris.material.base); const out: { -readonly [K in keyof HostEyeLook]: HostEyeLook[K] } = {};
  if (d?.flower) { const o = d.flower; const b = flowerBase(o, irisPupilRho(eye.pupil.shape, eye.pupil.size)); out.flower = { petals: flowerOutlines(irisFrame({ x: 0, y: 0 }, 1, 1, null), o, b, eye.seed).map((p) => p.pts), tint: o.tint ?? lighten(pal.light, 0.5), gap: o.gap, reach: Math.max(o.reach, b + 0.12), opacity: o.opacity, core: o.core, coreSize: o.coreSize }; }
  if (d?.halftone) { const o = d.halftone; out.halftone = { pitch: o.pitch, angle: o.angle, size: o.size, falloff: o.falloff, axisDeg: o.axisDeg, shape: o.shape, color: o.color ?? lighten(pal.light, 0.7), opacity: o.opacity }; }
  if (hasDepth) out.depth = { core: depth.core, rim: depth.rim, rimWidth: depth.rimWidth };
  const hl = eye.highlights.list.filter((h) => h.anchor === 'iris' && (h.shape === undefined || h.shape === 'circle' || h.shape === 'ellipse'));
  if (hl.length && (out.flower || out.halftone || hasDepth)) out.highlights = hl.map((h) => ({ x: h.x, y: h.y, r: h.size * Math.sqrt(h.aspect), opacity: h.opacity }));
  if (hasEdge) out.edge = { innerClear: edge.innerClear, tarsalPeak: edge.tarsalPeak };
  return out;
}
