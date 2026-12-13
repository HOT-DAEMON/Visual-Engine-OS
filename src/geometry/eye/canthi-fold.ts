import type { EyeSpec } from '../../schema';
import { CARUNCLE_MAX } from '../../schema/eye-canthi-fold';
import type { Frame, OpeningGeometry } from './opening';
import { lowerFrame, upperFrame } from './opening';
import { openingPolygon } from './opening-polygon';
import { verticalSpan } from './caruncle-body';
import { cubicAt, pointInPolygon, type Cubic } from './primitives';
import type { Vec } from './primitives';

// ------------------------------------------------------------------ Caroncule et pli épicanthique

export interface Caruncle {
  readonly cx: number;
  readonly cy: number;
  readonly rx: number;
  readonly ry: number;
}

type EdgeFrames = { readonly upper: (t: number) => Frame; readonly lower: (t: number) => Frame };

/** Courbure de l'arête côté nez (passe 29) : facteur appliqué aux déports des contrôles de l'arc. 0 = droite (×0), 0,5 = historique EXACT (×1), 1 = arquée (×1,5, au-delà l'arête déborderait de la zone du pli). */
export const epicanthusBow = (curvature: number): number => (curvature <= 0.5 ? 2 * curvature : 1 + (curvature - 0.5));

/** Position de l'ancrage le long des bords : t = 0,07 (historique) + 0,04 × `canthi.inner.position` (EYE-02A, passe 29) ; position 0 = exactement 0,07. */
export const innerAnchorT = (position = 0): number => 0.07 + 0.04 * position;
/** Part du canthus interne cachée par le pli épicanthique : à `amount` 1 la visibilité est divisée par 2 (le pli recouvre la caroncule). */
export const FOLD_COVER = 0.5;
/** Visibilité EFFECTIVE de la caroncule et de la plica (passe 30, `canthi.inner.visibility`) : `null` (historique) → `null` ; sinon `visibility × (1 − FOLD_COVER × epicanthicFold.amount)`. Source unique rendu / vérification. */
export const innerVisibility = (eye: Pick<EyeSpec, 'canthi' | 'epicanthicFold'>): number | null => { const v = eye.canthi.inner.visibility; return v === null ? null : v * (1 - FOLD_COVER * eye.epicanthicFold.amount); };
/** Centre de la fente au niveau du canthus interne (t = 0,07 + position) : point d'ancrage COMMUN de la caroncule, de la plica et du lac lacrymal (une seule définition). */
const innerAnchor = (g: OpeningGeometry, frames?: EdgeFrames, position = 0): Vec => {
  const t = innerAnchorT(position);
  const a = (frames ? frames.upper(t) : upperFrame(g, t)).pos;
  const b = (frames ? frames.lower(t) : lowerFrame(g, t)).pos;
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
};
const caruncleRx = (g: OpeningGeometry, size: number): number => caruncleRadiusX(g.w, size);
/** Rayon horizontal de la caroncule (px) pour une taille `size` : source UNIQUE du rendu, du recalage et de la vérification (passe 33). */
export const caruncleRadiusX = (w: number, size: number): number => w * 0.04 * (0.35 + 0.65 * size);
/** INVERSE de `caruncleRx` (passe 32) : la valeur de `canthi.inner.caruncle` dont le rayon horizontal vaut `rx` sur une ouverture de largeur `w` ; bornée à [0, CARUNCLE_MAX] (passe 33 : le plafond était 1, soit 0,08 w de large ; il est maintenant 0,106 w). */
export const caruncleSizeForRx = (w: number, rx: number): number => Math.min(CARUNCLE_MAX, Math.max(0, (rx / (w * 0.04) - 0.35) / 0.65));

/** `frames` (EYE-07E) : repères des bords perturbés ; la caroncule se loge entre les bords RÉELLEMENT dessinés (défaut : enveloppe). */
export function caruncleOf(g: OpeningGeometry, size: number, frames?: EdgeFrames, position = 0): Caruncle | null {
  if (size <= 0.005) return null;
  let m = innerAnchor(g, frames, position);
  // Passe 36 : sur un canthus interne très aigu (roundness ≲ 0,2, galerie 4 n° 17) le milieu des deux bords peut tomber HORS de la fente (le bord se courbe vers l'extérieur de la pointe) : le centre de la caroncule est alors ramené vers le centre de l'ouverture jusqu'à y entrer (≤ 60 pas de 1,5 %). Inchangé quand il est déjà dedans (tous les yeux valides).
  const poly = openingPolygon(g);
  if (!pointInPolygon(m, poly)) {
    const c = { x: (g.pi.x + g.po.x) / 2, y: (g.pi.y + g.po.y) / 2 };
    for (let k = 0; k < 60 && !pointInPolygon(m, poly); k++) m = { x: m.x + (c.x - m.x) * 0.015, y: m.y + (c.y - m.y) * 0.015 };
  }
  const rx = caruncleRx(g, size);
  return { cx: m.x, cy: m.y, rx, ry: rx * 1.2 };
}

export interface Plica {
  /** Contour fermé du croissant : arc convexe côté globe (sommet → base) puis arc concave côté caroncule (retour). */
  readonly outline: Vec[];
  /** Centre du croissant (au repos, sur l'axe de la fente). */
  readonly center: Vec;
  /** Demi-hauteur du croissant. */
  readonly halfHeight: number;
  /** Épaisseur maximale (entre les deux arcs). */
  readonly thickness: number;
}

/**
 * EYE-02D — plica semilunaris : croissant LATÉRAL à la caroncule (côté globe, donc vers `+g.s`). Le sommet et la base touchent les bords libres, l'arc convexe regarde le globe, l'arc
 * concave épouse la caroncule. `presence` (amount) règle l'épaisseur, `curvature` l'arc, `reach` la hauteur (fraction de l'ouverture locale). `caruncleSize` fixe seulement la place prise
 * par la caroncule (sans caroncule, la plica se loge contre le canthus avec la taille de référence 0,35).
 */
export function plicaOf(g: OpeningGeometry, p: NonNullable<NonNullable<EyeSpec['canthi']['inner']['plica']>>, caruncleSize: number, frames?: EdgeFrames, position = 0, tipX?: number, poly?: readonly Vec[]): Plica | null {
  if (p.amount <= 0.005) return null;
  const m = innerAnchor(g, frames, position);
  const rxC = caruncleRx(g, Math.max(caruncleSize, 0.35));
  const ta = innerAnchorT(position);
  const open = (frames ? frames.lower(ta) : lowerFrame(g, ta)).pos.y - (frames ? frames.upper(ta) : upperFrame(g, ta)).pos.y;   // ouverture locale au canthus
  let half = Math.max(0.5 * open * (0.35 + 0.55 * p.reach), g.h * 0.02);
  const thickOf = (h: number): number => h * (0.18 + 0.42 * p.amount) * (0.6 + 0.8 * p.curvature);
  // Passe 41 : ACCROCHÉE AU BOUT LIBRE du corps de la caroncule (`tipX`, source unique `caruncleTipX`) : le sommet de l'arc concave (0,3 × épaisseur côté globe de la base) touche le bout libre. Sans caroncule (`tipX` absent) : ancrage historique (cx = canthus + 0,95 rx de référence), qui s'écartait du bout libre jusqu'à 8,6 % de la largeur sur `diamond_v2`.
  // Plus loin du canthus la fente est moins ouverte : avec `poly` la demi-hauteur est bornée à 90 % de l'ouverture réelle à l'abscisse d'ancrage (la plica vit dans la fente).
  const cxOf = (h: number): number => (tipX === undefined ? m.x + g.s * rxC * 0.95 : tipX - g.s * 0.3 * thickOf(h));
  if (tipX !== undefined && poly) { const sp = verticalSpan(poly, cxOf(half)); if (sp) half = Math.max(Math.min(half, 0.9 * Math.min(m.y - sp.top, sp.bottom - m.y)), g.h * 0.01); }
  const thick = thickOf(half); const cx = cxOf(half);
  const top: Vec = { x: cx, y: m.y - half }; const bottom: Vec = { x: cx, y: m.y + half };
  const ctrlOuter: Vec = { x: cx + g.s * 2 * thick, y: m.y };   // arc convexe vers le globe
  const ctrlInner: Vec = { x: cx + g.s * 2 * thick * 0.3, y: m.y };   // arc concave côté caroncule (moins bombé : reste un croissant)
  const N = 10; const q = (a: Vec, c: Vec, b: Vec, t: number): Vec => ({ x: (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * c.x + t * t * b.x, y: (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * c.y + t * t * b.y });
  const outline: Vec[] = [];
  for (let i = 0; i <= N; i++) outline.push(q(top, ctrlOuter, bottom, i / N));
  for (let i = 1; i < N; i++) outline.push(q(bottom, ctrlInner, top, i / N));
  return { outline, center: { x: cx, y: m.y }, halfHeight: half, thickness: thick * (1 - 0.3) };
}

export interface FoldGeometry {
  /** Extrémités de la nouvelle bordure de la fente sur les bords supérieur et inférieur. */
  readonly pu: Vec;
  readonly pl: Vec;
  readonly c1: Vec;
  readonly c2: Vec;
  /** Recouvrement horizontal maximal depuis le canthus interne. */
  readonly cover: number;
  /** Contour fermé de la zone recouverte (sommets, dans l'ordre). */
  readonly region: Vec[];
  /** Arête extérieure du pli : arc côté nez, du haut du canthus vers le bas. */
  readonly arc: Cubic;
}

/**
 * Le pli recouvre le canthus interne : la fente se termine par une extrémité arrondie (raccordée en
 * tangente aux bords libres), et une arête de peau court côté nez.
 */
export function foldGeometry(g: OpeningGeometry, fold: EyeSpec['epicanthicFold']): FoldGeometry | null {
  if (fold.amount <= 0.001) return null;
  const cover = fold.amount * (0.03 + 0.09 * fold.reach) * g.w;
  const tFor = (at: (t: number) => Vec, c: number): number => {
    for (let k = 0; k <= 64; k++) {
      if (Math.abs(at(k / 64).x - g.pi.x) >= c) return k / 64;
    }
    return 1;
  };
  const upAt = (t: number): Vec => upperFrame(g, t).pos;
  const loAt = (t: number): Vec => lowerFrame(g, t).pos;
  const tu = tFor(upAt, cover);
  const tl = tFor(loAt, cover * 0.85);
  const pu = upAt(tu);
  const pl = loAt(tl);
  const Tu = upperFrame(g, tu).T;
  const Tl = lowerFrame(g, tl).T;
  const k = cover * 0.9;
  // Raccord C1 : on quitte le bord supérieur vers le canthus (-Tu) et on rejoint le bord inférieur dans le sens +Tl.
  const c1: Vec = { x: pu.x - Tu.x * k, y: pu.y - Tu.y * k };
  const c2: Vec = { x: pl.x - Tl.x * k, y: pl.y - Tl.y * k };

  const region: Vec[] = [];
  const M = 12;
  for (let i = 0; i <= M; i++) region.push(cubicAt(pu, c1, c2, pl, i / M));
  for (let i = 1; i <= M; i++) region.push(loAt(tl * (1 - i / M)));
  region.push({ x: g.pi.x - g.s * cover * 0.35, y: g.pi.y });
  for (let i = 1; i < M; i++) region.push(upAt((tu * i) / M));

  const S: Vec = { x: g.pi.x + g.s * g.w * 0.02, y: g.pi.y - g.h * 0.12 };
  const E: Vec = { x: g.pi.x + g.s * g.w * 0.005, y: g.pi.y + g.h * 0.16 };
  const kb = epicanthusBow(fold.curvature ?? 0.5);
  const arc: Cubic = {
    p0: S,
    p1: { x: S.x - g.s * cover * 1.4 * kb, y: S.y + g.h * 0.04 },
    p2: { x: E.x - g.s * cover * 1.6 * kb, y: E.y - g.h * 0.05 },
    p3: E,
  };
  return { pu, pl, c1, c2, cover, region, arc };
}


/** Ellipse d'ombre (repère local) : lac lacrymal du canthus interne et commissure du canthus externe. */
export interface CornerShade { readonly cx: number; readonly cy: number; readonly rx: number; readonly ry: number }
export const OUTER_ANCHOR_T = 0.93;

/** EYE-02A profondeur (passe 29) : ombre du lac lacrymal, un peu côté nez de l'ancrage de la caroncule ; `null` si `depth` ≈ 0. Dessinée DANS l'ouverture. */
export function innerLakeOf(g: OpeningGeometry, depth: number, frames?: EdgeFrames, position = 0): CornerShade | null {
  if (depth <= 0.005) return null;
  const m = innerAnchor(g, frames, position); const ta = innerAnchorT(position);
  const open = (frames ? frames.lower(ta) : lowerFrame(g, ta)).pos.y - (frames ? frames.upper(ta) : upperFrame(g, ta)).pos.y;
  return { cx: m.x - g.s * g.w * 0.012, cy: m.y, rx: g.w * (0.05 + 0.05 * depth), ry: Math.max(open * 0.75, g.h * 0.1) };
}

/** Décalage externe du centre de la commissure (fraction de w). Passe 30 : 0,01 → 0,005 — à 0,01 le centre sortait de l'ouverture sur le style `triangle` (trouvé en branchant les feuilles à `generateRandomFace`). */
export const OUTER_CORNER_SHIFT = 0.005;
/** EYE-02B visibilité (passe 29) : commissure latérale, ombre dans l'ouverture au canthus externe ; `null` si `visibility` ≈ 0. */
export function outerCornerOf(g: OpeningGeometry, visibility: number, frames?: EdgeFrames): CornerShade | null {
  if (visibility <= 0.005) return null;
  const t = OUTER_ANCHOR_T;
  const a = (frames ? frames.upper(t) : upperFrame(g, t)).pos; const b = (frames ? frames.lower(t) : lowerFrame(g, t)).pos;
  const open = b.y - a.y;
  return { cx: (a.x + b.x) / 2 + g.s * g.w * OUTER_CORNER_SHIFT, cy: (a.y + b.y) / 2, rx: g.w * (0.07 + 0.06 * visibility), ry: Math.max(open * 0.9, g.h * 0.12) };
}
