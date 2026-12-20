import { hex } from '../color';
import { PART } from '../mesh';
import { buildParts } from '../parts';
import { rasterize } from '../raster';
import { defaultFrame, renderHead } from '../render';
import { withRig } from '../roll';
import type { HeadTurnSpec } from '../types';
import { check, type Check } from '../verify-types';
import { lightOf, LIT_PATTERN } from './verify-lit';
import { CREASE_HI } from './core';

/**
 * COUCHE DE VÉRIFICATION DES VUES du nez volumétrique (`docs/NOSE-VOLUME-VIEWS.md`) : le nez est UN volume, il doit se lire comme tel de face, de trois quarts et de profil, y compris dans l'ombre.
 * Trois constats mesurés sur le rendu éclairé (intérieur du nez à 3 px au moins du contour, cavités exclues) : la structure de l'ombre, les plis lisibles dans l'ombre, la constance de la modélisation d'une vue à l'autre.
 * Les bornes sont des choix de style calibrés sur les rendus de ce moteur (14 familles, graine 102), pas des mesures sur des sujets réels.
 */
export interface ViewFacts {
  /** Pixels du nez intérieur. */ readonly area: number;
  /** Arêtes de ton (écart > 12 sur 255) par racine de l'aire intérieure : la modélisation lue dans la vue. */ readonly edge: number;
  /** Pixels d'ombre (valeur sous le milieu peau / ombre de peau) et tons distincts (≥ 4 % de l'ombre), part du ton dominant. */ readonly shadow: number; readonly shadowTones: number; readonly shadowDominant: number;
  /** Plis (occlusion du champ ≥ `CREASE_HI`) dans l'ombre : nombre et part plus sombre de 6 niveaux que l'ombre voisine. */ readonly creases: number; readonly creaseRead: number;
}
const luma = (r: number, g: number, b: number): number => 0.299 * r + 0.587 * g + 0.114 * b;
const BIN = 6, PX = 720, EDGE = 6;   // le trait d'encre du contour fait ≈ 4,5 px à 720 px : l'intérieur est lu au-delà

/** Rendu éclairé du nez à une vue : masque intérieur (à plus de `EDGE` px du contour, cavités exclues), luminance par pixel, occlusion du champ du nez, seuil peau / ombre de peau. */
export interface LitView { readonly W: number; readonly N: number; readonly inner: Uint8Array; readonly area: number; readonly Y: (k: number) => number; readonly occ: (k: number) => number; readonly cut: number }
export function litView(s: HeadTurnSpec, yaw: number, pitch: number, pattern = LIT_PATTERN): LitView {
  const view = { yaw, pitch, roll: 0 }, fr = defaultFrame(PX), g = rasterize(buildParts(s), withRig(view, s), fr), r = renderHead(view, s, { frame: fr, ss: 1, background: '#ffffff', light: lightOf(pattern) }), W = g.w, N = g.id.length;
  const mask = new Uint8Array(N); for (let k = 0; k < N; k++) if (g.id[k] === PART.nose && g.uv[2 * k]! <= 0.02) mask[k] = 1;
  const inner = new Uint8Array(N); let area = 0;
  for (let k = (EDGE + 1) * W; k < N - (EDGE + 1) * W; k++) { if (!mask[k]) continue; let ok = true; for (let d = 1; d <= EDGE && ok; d++) if (!mask[k - d] || !mask[k + d] || !mask[k - d * W] || !mask[k + d * W]) ok = false; if (ok) { inner[k] = 1; area++; } }
  const Y = (k: number): number => luma(r.rgba[4 * k]!, r.rgba[4 * k + 1]!, r.rgba[4 * k + 2]!), cut = (luma(...hex(s.palette.skin) as [number, number, number]) + luma(...hex(s.palette.skinShade) as [number, number, number])) / 2;
  return { W, N, inner, area, Y, occ: (k) => 1 - g.uv[2 * k + 1]!, cut };
}

export function viewFacts(s: HeadTurnSpec, yaw: number, pitch: number, pattern = LIT_PATTERN): ViewFacts {
  const { W, N, inner, area, Y, occ, cut } = litView(s, yaw, pitch, pattern);
  let edges = 0, shadow = 0; const hist = new Map<number, number>(), sy: number[] = [], crease: number[] = [];
  for (let k = 0; k < N; k++) {
    if (!inner[k]) continue;
    if (inner[k + 1] && Math.abs(Y(k) - Y(k + 1)) > 12) edges++; if (inner[k + W] && Math.abs(Y(k) - Y(k + W)) > 12) edges++;
    if (Y(k) >= cut) continue;
    shadow++; const b = Math.round(Y(k) / BIN); hist.set(b, (hist.get(b) ?? 0) + 1);
    if (occ(k) >= CREASE_HI) crease.push(Y(k)); else sy.push(Y(k));
  }
  const tones = [...hist].filter(([, v]) => v >= 0.04 * Math.max(1, shadow)), med = sy.length ? sy.sort((a, b) => a - b)[sy.length >> 1]! : 0;
  return { area, edge: edges / Math.sqrt(Math.max(1, area)), shadow, shadowTones: tones.length, shadowDominant: shadow ? Math.max(0, ...hist.values()) / shadow : 1, creases: crease.length, creaseRead: crease.length ? crease.filter((y) => y <= med - 6).length / crease.length : 1 };
}

/** Vues lues par les règles : de face et de profil (grande part du nez dans l'ombre sous l'éclairage par défaut), plus deux vues de trois quarts pour la constance. */
const YAWS = [0, 30, 60, 90] as const;
/** Une vue sans assez d'ombre ou de plis n'est pas jugée (la règle ne porte pas sur elle). */
const MIN_SHADOW = 60, MIN_CREASES = 20;

/** Cohérence des volumes entre les vues et structure de l'ombre (4 rendus éclairés à 720 px). */
export function noseVolumeViews(s: HeadTurnSpec): Check[] {
  const f = YAWS.map((yaw) => viewFacts(s, yaw, 0)), shadowed = [f[0]!, f[3]!], sorted = f.map((v) => v.edge).sort((a, b) => a - b), median = (sorted[1]! + sorted[2]!) / 2;
  const tones = shadowed.filter((v) => v.shadow >= MIN_SHADOW).map((v) => v.shadowTones), read = shadowed.filter((v) => v.creases >= MIN_CREASES).map((v) => v.creaseRead);
  return [
    check('anatomy', 'vol.nose.creases-in-shadow', 'Les plis du nez (occlusion ≥ 0,24) restent lisibles dans l\'ombre, de face et de profil : part plus sombre que l\'ombre voisine (pire des deux vues)', read.length ? Math.min(...read) : 1, 0.6, 1),
    check('style', 'vol.nose.shadow-tones', 'L\'ombre du nez n\'est pas d\'un seul ton, de face et de profil : tons distincts (≥ 4 % de l\'ombre, pire des deux vues)', tones.length ? Math.min(...tones) : 3, 3, 10),
    check('style', 'vol.nose.view-coherence', 'Le volume se lit autant de profil que de face : arêtes de ton par racine d\'aire, pire vue ÷ médiane des vues 0°, 30°, 60°, 90°', Math.min(...f.map((v) => v.edge)) / Math.max(1e-9, median), 0.7, 1),
  ];
}
