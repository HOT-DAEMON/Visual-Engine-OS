import { v3 } from '../math';
import type { V3 } from '../types';
import { sdCapsule, sdCapsuleAP, sdEllipsoid, smax, smin } from './prims';

/**
 * STRUCTURES INDIVIDUALISÉES du champ du nez (`docs/NOSE-ANATOMY.md`). Pas un second générateur : des morceaux de distance signée que `sdf.ts` compose dans SON volume.
 *  · CRUS LATÉRAL (cartilage alaire majeur, branche latérale) : du dôme, il file en dehors et vers le haut sur la moitié avant de l'aile, puis plonge vers l'orifice piriforme.
 *    Sans lui, rien ne reliait la pointe à l'aile : un puits les séparait (nez « en haltère », trois billes).
 *  · TISSUS FIBRO-GRAISSEUX : supra-pointe et lobule alaire ; SEPTUM DORSAL : crête ou méplat du tiers moyen. Tous nuls par défaut.
 *  · CRUS MÉDIAUX (columelle) : DEUX cartilages accolés, qui pendent sous le plancher ; leur écartement creuse le sillon médian de la columelle et évase les pieds.
 * Les cotes sont des CHOIX de canon artistique calés sur les rendus de ce moteur, pas des mesures sur des sujets.
 */
export interface CrusAnchors {
  readonly side: -1 | 1;
  /** Point du dôme, coude au-dessus de l'aile, fin vers l'orifice piriforme. */
  readonly a: V3; readonly b: V3; readonly c: V3;
  /** Rayons aux trois points. */
  readonly ra: number; readonly rb: number; readonly rc: number;
}

export interface CrusInput {
  readonly side: -1 | 1;
  readonly tip: V3; readonly rx: number; readonly ry: number; readonly rz: number;
  /** Demi-largeur du lobule SANS la peau (`regions.lobule.rx`) : le cartilage ne s'amincit pas avec la peau qui le drape, son rayon ne doit donc pas suivre `skinRegions.tip`. */
  readonly rCartilage: number;
  /** `skinRegions.alae` : une peau d'aile amincie fait reculer le flanc de l'aile, le coude du crus s'avance d'autant pour le rejoindre. */
  readonly alaeSkin: number;
  readonly wing: { readonly c: V3; readonly ex: number; readonly ey: number; readonly ez: number };
  /** `lateralCrus.width` (0 … 1), `.cephalic` (−1 … 1), `.asymmetry` (−1 … 1). */
  readonly width: number; readonly cephalic: number; readonly asymmetry: number;
  /** Attache au dôme (suit `domeSkew`). */ readonly dome: { readonly dy: number; readonly scale: number };
}

/** Rayon du crus au dôme à `width` = 0,5, en demi-largeurs du lobule. */
const CRUS_REACH_THIN = 0.16, CRUS_R = 0.34, CRUS_GAIN_MAX = 1.55, CRUS_MARGIN = 0.0045;

export function crusAnchors(i: CrusInput): CrusAnchors {
  const s = i.side, w = i.wing, gain = Math.min(CRUS_GAIN_MAX, (0.84 + 0.5 * i.width) * (1 + 0.35 * i.asymmetry * s)), r = CRUS_R * i.rCartilage * gain;
  // le crus ne passe jamais devant la pronasale : sa sphère de tête, gonflée par le congé, reste `CRUS_MARGIN` derrière elle
  const a = v3(i.tip.x + s * i.rx * 0.45, i.tip.y - i.ry * 0.2 + i.dome.dy, Math.min(i.tip.z + i.rz * 0.3, i.tip.z + i.rz - r * i.dome.scale - CRUS_MARGIN));
  // coude : en avant de l'aile, sur la ligne dôme → aile (la coupe transversale de la pointe à l'aile reste convexe puis fuit, sans puits) ; « céphalique » le remonte vers le dorsum, « caudal » le rabat vers le rebord
  const mix = (p: number, q: number, t: number): number => p + (q - p) * t;
  const b = v3(mix(a.x, w.c.x, 0.66 + CRUS_REACH_THIN * Math.max(0, -i.alaeSkin)), Math.min(a.y, mix(a.y, w.c.y - w.ey * 0.45, 0.6)) - w.ey * (i.cephalic > 0 ? 0.18 : 0.08) * i.cephalic, mix(a.z, w.c.z + w.ez * 0.7, 0.5));
  const c = v3(w.c.x + s * w.ex * 0.08, w.c.y - w.ey * (0.5 + (i.cephalic > 0 ? 0.62 : 0.4) * i.cephalic), w.c.z + w.ez * 0.25);
  return { side: s, a, b, c, ra: r * Math.max(1, i.dome.scale), rb: r * 0.84, rc: r * 0.5 };
}

/** Distance signée aux deux segments d'un crus latéral. */
export const sdCrus = (x: number, y: number, z: number, k: CrusAnchors): number =>
  smin(sdCapsule(x, y, z, k.a, k.b, k.ra, k.rb), sdCapsule(x, y, z, k.b, k.c, k.rb, k.rc), 0.008);

/** Écart de chaque crus au plan médian à `crura` = 1, et affinement de chacun (en rayons de columelle). */
const CRURA_GAP = 0.6, CRURA_SLIM = 0.24;
/** Saillie (U) ajoutée à la columelle sous le plancher à `relief` = 1. */
export const COLUMELLA_DROP = 0.0058;

export interface ColumellaInput {
  /** Axe : infra-pointe → milieu → pied. */
  readonly c0: V3; readonly c1: V3; readonly c2: V3;
  readonly r: number; /** Étirement de la section vue de profil. */ readonly k: number;
  /** `columella.relief` (0 … 1), `columella.crura` (0 … 1). */
  readonly relief: number; readonly crura: number;
}
/** Rayon de chaque crus : ils s'affinent en s'écartant. C'est aussi le dessous RÉEL de la columelle, sur lequel se cale la cassure sous la pointe. */
export const cruraRadius = (r: number, crura: number): number => r * (1 - CRURA_SLIM * crura);
/** Demi-écart (U) des axes des deux crus. */
export const cruraOffset = (r: number, crura: number): number => r * CRURA_GAP * crura;

/** Columelle : les deux crus médiaux (confondus à `crura` = 0) et leurs pieds. */
export function columellaField(i: ColumellaInput): (x: number, y: number, z: number) => number {
  const gap = cruraOffset(i.r, i.crura), r = cruraRadius(i.r, i.crura), drop = COLUMELLA_DROP * i.relief;
  const c1 = v3(i.c1.x, i.c1.y + drop, i.c1.z), c2 = v3(i.c2.x, i.c2.y + drop * 0.45, i.c2.z);
  const sides = (gap > 0 ? [-1, 1] : [0]).map((s) => ({ a: v3(i.c0.x + s * gap * 0.7, i.c0.y, i.c0.z), b: v3(c1.x + s * gap, c1.y, c1.z), c: v3(c2.x + s * gap, c2.y, c2.z) }));
  const flare = i.r * (0.75 + 0.55 * i.crura);
  return (x, y, z) => {
    let d = Infinity;
    for (const q of sides) d = Math.min(d, sdCapsuleAP(x, y, z, q.a, q.b, r * 1.05, r, i.k), sdCapsuleAP(x, y, z, q.b, q.c, r, r * 1.02, i.k));
    const feet = Math.min(sdEllipsoid(x - c2.x - flare, y - c2.y, z - c2.z, i.r, i.r * 0.9, i.r * 1.3), sdEllipsoid(x - c2.x + flare, y - c2.y, z - c2.z, i.r, i.r * 0.9, i.r * 1.3));
    return smin(d, feet, 0.005);
  };
}

/** Dôme de côté `side` sous `domeSkew` : remontée (U) et facteur de taille. */
export const domeSkewOf = (skew: number, side: -1 | 1, ry: number): { dy: number; scale: number } => ({ dy: -DOME_LIFT * ry * skew * side, scale: 1 + DOME_GROW * skew * side });
const DOME_LIFT = 0.11, DOME_GROW = 0.1;

/**
 * RELIEFS DE SURFACE (supra-pointe, septum dorsal) : un décalage du champ, fenêtré. Il déplace la peau le long de sa NORMALE et suit donc la pente du dos ;
 * une primitive droite (capsule, plan) entaillait le lobule ou y laissait un accroc. Cotes (U) : profondeur de la cassure, comblement ; saillie de la crête septale, creux du méplat.
 */
const BREAK_CUT = 0.0048, FILL_PROUD = 0.0045, CREST_PROUD = 0.0032, FLAT_CUT = 0.0034;
/** Seuls les points proches de la face AVANT sont décalés (profondeur U derrière elle), jamais les flancs profonds ni la joue. */
const RELIEF_BACK = 0.028;
const ramp = (a: number, b: number, v: number): number => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

export interface SupratipInput {
  readonly x: number; readonly y: number; readonly rx: number; readonly ry: number;
  /** Profondeur z de la face avant à la hauteur de la supra-pointe (profil ou lobule, le plus avancé). */
  readonly front: number; readonly amount: number;
}
/** Supra-pointe : graisse qui comble (> 0) ou dépression transversale (< 0). Rend le champ modifié. */
export function supratipField(i: SupratipInput): (d: number, x: number, y: number, z: number) => number {
  const t = i.amount; if (t === 0) return (d) => d;
  const amp = (t > 0 ? -FILL_PROUD : -BREAK_CUT) * t, w = i.ry * 0.42;
  return (d, x, y, z) => {
    const u = (y - i.y) / w; if (Math.abs(u) >= 1.6) return d;
    return d + amp * (1 - ramp(0, 1.6, Math.abs(u))) * (1 - ramp(0, 1.7 * i.rx, Math.abs(x - i.x))) * ramp(i.front - 2 * RELIEF_BACK, i.front - RELIEF_BACK, z);
  };
}

/** Profondeur (U) du pincement du lobule alaire à −1. */
const DIMPLE = 0.0085;
/** Lobule alaire fibro-graisseux : coussinet ajouté (> 0) ou fossette (< 0), en arrière et en bas de l'aile. */
export function alarLobuleField(side: -1 | 1, w: { readonly c: V3; readonly ex: number; readonly ey: number; readonly ez: number }, amount: number): (d: number, x: number, y: number, z: number) => number {
  if (amount > 0) {
    const c = v3(w.c.x + side * w.ex * 0.3 * amount, w.c.y + w.ey * 0.25, w.c.z + w.ez * 0.15), g = 0.55 + 0.3 * amount;
    return (d, x, y, z) => smin(d, sdEllipsoid(x - c.x, y - c.y, z - c.z, w.ex * g, w.ey * g, w.ez * 0.75), 0.008);
  }
  if (amount < 0) {
    // pincement : l'aile perd son coussinet postéro-inférieur (rabotée par une grande sphère posée dehors, donc un méplat peu profond et jamais une cuvette)
    const R = 0.05, c = v3(w.c.x + side * (w.ex + R + DIMPLE * amount), w.c.y + w.ey * 0.35, w.c.z + w.ez * 0.2);
    return (d, x, y, z) => smax(d, R - Math.hypot(x - c.x, y - c.y, z - c.z), 0.012);
  }
  return (d) => d;
}

/** Septum dorsal entre la jonction os-cartilage (`y0`) et la supra-pointe (`y1`) : crête (> 0) ou méplat (< 0) sur l'arête `ridge(y)` → [x, z, demi-largeur]. */
export function septalDorsumField(y0: number, y1: number, ridge: (y: number) => readonly [number, number, number], amount: number): (d: number, x: number, y: number, z: number) => number {
  if (amount === 0 || y1 <= y0) return (d) => d;
  return (d, x, y, z) => {
    if (y <= y0 || y >= y1) return d;
    const u = (y - y0) / (y1 - y0), fade = ramp(0, 0.35, u) * (1 - ramp(0.55, 1, u)), [cx, cz, half] = ridge(y), dx = Math.abs(x - cx), gate = ramp(cz - 2 * RELIEF_BACK, cz - RELIEF_BACK, z);
    // crête : étroite et pointue ; méplat : large à bords nets, qui restent comme deux lignes dorsales
    const w = amount > 0 ? 1 - ramp(0, Math.max(0.006, half * 0.45), dx) : 1 - ramp(half * 0.3, Math.max(0.008, half * 0.66), dx);
    return d - (amount > 0 ? CREST_PROUD : FLAT_CUT) * amount * fade * w * gate;
  };
}
