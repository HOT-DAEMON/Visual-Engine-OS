import { PART } from '../mesh';
import { buildParts } from '../parts';
import { rasterize } from '../raster';
import { defaultFrame } from '../render';
import { withRig } from '../roll';
import type { HeadTurnSpec, V3, View } from '../types';
import { check, type Check, type Layer } from '../verify-types';
import { creaseRuns, extent, FACET_BURIED, FACET_MIN, facetDots, facetLines, facetStrength, type CreaseDot } from './crease-stroke';
import { noseVolume } from './mesh';
import { columellaBand } from './transitions';
import { celSmoothCheck, creaseReadCheck, inkFloatCheck } from './verify-draw';

/**
 * VÉRIFICATION DES RELATIONS DESSINÉES (`docs/NOSE-P2-RELATIONS-2.md`), dans les trois couches du projet :
 *  · GÉOMÉTRIE : le pli lobule-aile est posé sur la peau ; la lumière de la columelle n'entre pas dans les narines ;
 *  · ANATOMIE : vue d'en dessous, la columelle relie les pieds à la pointe d'un seul tenant ; le pli lobule-aile existe quand le réglage le demande, et seulement alors ;
 *  · STYLE : aucun pli n'est réduit à une tache d'encre.
 * Les bornes sont des choix de dessin calibrés sur les familles du projet, pas des normes anatomiques.
 */
const HEIGHT = 900, UNDER: View = { yaw: 0, pitch: 32, roll: 0 };
export type Band = (spec: HeadTurnSpec, p: V3, n: V3) => number;

const frameOf = (s: HeadTurnSpec, v: View) => { const view = withRig(v, s), f = defaultFrame(HEIGHT); return { view, g: rasterize(buildParts(s), view, f), ppu: f.ppu }; };

/** Vue de dessous : part de la longueur de columelle couverte d'un seul tenant, et part des pixels de narine recouverts. */
export function columellaFacts(s: HeadTurnSpec, band: Band = columellaBand): { span: number; spill: number } {
  const { g } = frameOf(s, UNDER), [c0, , c2] = noseVolume(s).field.anchors.columella, w = g.w;
  const on = new Uint8Array(g.id.length);
  let narine = 0, over = 0;
  for (let k = 0; k < on.length; k++) {
    if (g.id[k] !== PART.nose) continue;
    const b = band(s, { x: g.P[3 * k]!, y: g.P[3 * k + 1]!, z: g.P[3 * k + 2]! }, { x: g.N[3 * k]!, y: g.N[3 * k + 1]!, z: g.N[3 * k + 2]! }) > 0.5;
    if (g.uv[2 * k]! > 0.08) { narine++; if (b) over++; } else if (b) on[k] = 1;
  }
  let size = 0, span = 0;
  for (let a = 0; a < on.length; a++) {
    if (on[a] !== 1) continue;
    const part = [a]; on[a] = 2;
    let z0 = g.P[3 * a + 2]!, z1 = z0;
    for (let i = 0; i < part.length; i++) { const k = part[i]!; z0 = Math.min(z0, g.P[3 * k + 2]!); z1 = Math.max(z1, g.P[3 * k + 2]!); for (const j of [k - 1, k + 1, k - w, k + w]) if (on[j] === 1) { on[j] = 2; part.push(j); } }
    if (part.length > size) { size = part.length; span = (z1 - z0) / Math.max(1e-4, c0.z - c2.z); }
  }
  return { span, spill: over / Math.max(1, narine) };
}

/** Lacets où le pli lobule-aile doit se lire. */
export const FACET_YAWS = [0, 30, -30] as const;
/** Longueur à l'écran (U) du plus long pli lobule-aile visible, toutes vues `FACET_YAWS`. */
export function facetLength(s: HeadTurnSpec): number {
  let best = 0;
  for (const yaw of FACET_YAWS) {
    const { view, g, ppu } = frameOf(s, { yaw, pitch: 0, roll: 0 });
    for (const r of creaseRuns(s, view, g, ppu, FACET_BURIED, facetLines(s, view))) best = Math.max(best, extent(r.run) / ppu);
  }
  return best;
}
/** Écart maximal (U) entre un point du pli et la peau. */
export function facetGap(s: HeadTurnSpec, dots: readonly (readonly CreaseDot[])[] = facetDots(s)): number {
  const S = noseVolume(s).field.sdf;
  return Math.max(0, ...dots.flat().map((d) => Math.abs(S(d.p.x, d.p.y, d.p.z))));
}
/** Nombre de traits (pli aile-joue et lobule-aile) plus courts à l'écran que `floor` (U). `least` = 0 : témoin, filtre retiré. */
export function inkBlots(s: HeadTurnSpec, floor = 0.01, least?: number): number {
  let count = 0;
  for (const yaw of [0, 30, -30, 65, -65]) {
    const { view, g, ppu } = frameOf(s, { yaw, pitch: 0, roll: 0 });
    for (const r of [...creaseRuns(s, view, g, ppu, undefined, undefined, least), ...creaseRuns(s, view, g, ppu, FACET_BURIED, facetLines(s, view), least)]) if (r.run.length && extent(r.run) < floor * ppu) count++;
  }
  return count;
}

export const COLUMELLA_SPAN_MIN = 0.7, SPILL_MAX = 0.02, FACET_GAP_MAX = 0.0025, FACET_LEN_MIN = 0.01;
/** Les règles d'une couche ; vide en ombre calculée (ces dessins n'y existent pas). */
export function noseRelationChecks(s: HeadTurnSpec, layer: Layer): Check[] {
  const v = s.nose.regions?.volume;
  if (!v || v.v.material.shading === 'computed') return [];
  if (layer === 'geometry') return [
    check(layer, 'vol.nose.facet-on-skin', 'Pli lobule-aile posé sur la peau (écart maximal, U)', facetGap(s), 0, FACET_GAP_MAX),
    check(layer, 'vol.nose.columella-clear', 'La lumière de la columelle n’entre pas dans les narines (part des pixels de narine recouverts, contre-plongée)', columellaFacts(s).spill, 0, SPILL_MAX),
  ];
  if (layer === 'anatomy') {
    const drawn = facetStrength(s) >= FACET_MIN, length = facetLength(s);
    return [
      check(layer, 'vol.nose.columella-read', 'Contre-plongée : la columelle relie ses pieds à la pointe d’un seul tenant (part de sa longueur)', columellaFacts(s).span, COLUMELLA_SPAN_MIN, 2),
      creaseReadCheck(s),
      check(layer, 'vol.nose.facet-read', 'Pli lobule-aile : longueur visible (U), présent si `tip.alarBlend` le demande, absent sinon', length, drawn ? FACET_LEN_MIN : 0, drawn ? 0.2 : 0),
    ];
  }
  return [check(layer, 'vol.nose.ink-blot', 'Aucun pli réduit à une tache d’encre (traits plus courts que 0,01 U, cinq vues)', inkBlots(s), 0, 0), celSmoothCheck(s), inkFloatCheck(s)];
}
