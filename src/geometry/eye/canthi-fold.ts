import type { EyeSpec } from '../../schema';
import type { Frame, OpeningGeometry } from './opening';
import { lowerFrame, upperFrame } from './opening';
import { cubicAt, type Cubic } from './primitives';
import type { Vec } from './primitives';

// ------------------------------------------------------------------ Caroncule et pli épicanthique

export interface Caruncle {
  readonly cx: number;
  readonly cy: number;
  readonly rx: number;
  readonly ry: number;
}

type EdgeFrames = { readonly upper: (t: number) => Frame; readonly lower: (t: number) => Frame };

/** Centre de la fente au niveau du canthus interne (t = 0,07) : point d'ancrage COMMUN de la caroncule et de la plica (une seule définition). */
const innerAnchor = (g: OpeningGeometry, frames?: EdgeFrames): Vec => {
  const a = (frames ? frames.upper(0.07) : upperFrame(g, 0.07)).pos;
  const b = (frames ? frames.lower(0.07) : lowerFrame(g, 0.07)).pos;
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
};
const caruncleRx = (g: OpeningGeometry, size: number): number => g.w * 0.04 * (0.35 + 0.65 * size);

/** `frames` (EYE-07E) : repères des bords perturbés ; la caroncule se loge entre les bords RÉELLEMENT dessinés (défaut : enveloppe). */
export function caruncleOf(g: OpeningGeometry, size: number, frames?: EdgeFrames): Caruncle | null {
  if (size <= 0.005) return null;
  const m = innerAnchor(g, frames);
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
export function plicaOf(g: OpeningGeometry, p: NonNullable<NonNullable<EyeSpec['canthi']['inner']['plica']>>, caruncleSize: number, frames?: EdgeFrames): Plica | null {
  if (p.amount <= 0.005) return null;
  const m = innerAnchor(g, frames);
  const rxC = caruncleRx(g, Math.max(caruncleSize, 0.35));
  const open = (frames ? frames.lower(0.07) : lowerFrame(g, 0.07)).pos.y - (frames ? frames.upper(0.07) : upperFrame(g, 0.07)).pos.y;   // ouverture locale au canthus
  const half = Math.max(0.5 * open * (0.35 + 0.55 * p.reach), g.h * 0.02);
  const cx = m.x + g.s * rxC * 0.95;   // contre la caroncule, côté globe
  const thick = half * (0.18 + 0.42 * p.amount) * (0.6 + 0.8 * p.curvature);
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
  const arc: Cubic = {
    p0: S,
    p1: { x: S.x - g.s * cover * 1.4, y: S.y + g.h * 0.04 },
    p2: { x: E.x - g.s * cover * 1.6, y: E.y - g.h * 0.05 },
    p3: E,
  };
  return { pu, pl, c1, c2, cover, region, arc };
}

