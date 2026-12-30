import { halfWidthAt, rightSamples, type FaceLandmarks } from '../../face';
import type { SkinZoneId } from '../../schema';

/**
 * CARTE ANATOMIQUE DE LA PEAU : toute marque, tout champ est défini en (θ, v), JAMAIS en pixels.
 *   θ : azimut autour de la tête (0° face, +90° côté droit de l'image, ±180° nuque) ;
 *   v : hauteur canonique entre REPÈRES (0 sommet, 0,36 sourcils, 0,44 yeux, 0,64 base du nez, 0,75 bouche, 1 menton, 1,45 base du cou).
 * Ouvrir la mâchoire ou changer les proportions déplace les repères, donc les marques SUIVENT la surface ; tourner la tête ne change pas (θ, v).
 * Coordonnées métriques : s = θ (rad) × 78 mm, t = v × 220 mm (tête adulte canonique) : les tailles des marques ont une unité.
 */
export const HEAD_RADIUS_MM = 78, V_MM = 220;
export const V_ANCHORS = { top: 0, brow: 0.36, eye: 0.44, noseBase: 0.64, mouth: 0.75, chin: 1, neckBase: 1.45 } as const;
export interface SkinPoint { readonly theta: number; readonly v: number }
export const sOf = (theta: number): number => (theta * Math.PI * HEAD_RADIUS_MM) / 180;
export const tOf = (v: number): number => v * V_MM;

/** Correspondance par morceaux, monotone, entre ordonnées des repères et `v`. */
export function vMap(ys: readonly number[], vs: readonly number[]): { toV: (y: number) => number; toY: (v: number) => number } {
  const interp = (x: number, a: readonly number[], b: readonly number[]): number => {
    let i = 1; while (i < a.length - 1 && x > a[i]!) i++;
    const x0 = a[i - 1]!, x1 = a[i]!;
    return b[i - 1]! + ((x - x0) / (x1 - x0 || 1e-9)) * (b[i]! - b[i - 1]!);
  };
  return { toV: (y) => interp(y, ys, vs), toY: (v) => interp(v, vs, ys) };
}

export interface FaceChart {
  /** Pixel du repère du visage → point anatomique (vue de face ou tête tournée de `yawDeg`). */
  readonly toSkin: (x: number, y: number) => SkinPoint;
  /** Point anatomique → pixel ; `visible` faux quand la surface tourne le dos à la caméra. */
  readonly toPixel: (p: SkinPoint) => { x: number; y: number; visible: boolean };
  /** Millimètres de peau par pixel de l'hôte (sert au filtrage de niveau de détail). */
  readonly mmPerPx: number;
}

export function faceChart(lm: FaceLandmarks, yawDeg = 0): FaceChart {
  const { H } = lm, top = -H / 2, order = [top, lm.eyeY - 0.08 * H, lm.eyeY, lm.noseBaseY, lm.mouthY, lm.chinY, lm.neck.bottomY];
  for (let i = 1; i < order.length; i++) order[i] = Math.max(order[i]!, order[i - 1]! + 1e-3);
  const m = vMap(order, Object.values(V_ANCHORS)), samples = rightSamples(lm.outline);
  // Demi-largeur de la surface à la hauteur y : contour de la tête, puis cou. Raccord continu sous le menton.
  const hw = (y: number): number => {
    const head = y < lm.chinY ? halfWidthAt(lm.outline, Math.max(top + 0.004 * H, y), samples) : 0;
    const neck = y > lm.neck.topY ? lm.neck.half : 0;
    return Math.max(head, neck, lm.chin.half * 0.6);
  };
  const clampS = (q: number): number => Math.max(-1, Math.min(1, q));
  return {
    toSkin: (x, y) => ({ theta: (Math.asin(clampS(x / hw(y))) * 180) / Math.PI - yawDeg, v: m.toV(y) }),
    toPixel: (p) => { const y = m.toY(p.v), a = ((p.theta + yawDeg) * Math.PI) / 180; return { x: Math.sin(a) * hw(y), y, visible: Math.cos(a) > 0 }; },
    mmPerPx: 150 / lm.W,
  };
}

/** Une région anatomique : ellipse douce de la carte, avec ses voisines (topologie) et sa nature. */
export interface Zone {
  readonly id: SkinZoneId;
  /** Centre |θ| (les régions paires sont symétriques) et v ; demi-axes en degrés et en v. */
  readonly theta: number; readonly v: number; readonly rt: number; readonly rv: number;
  readonly paired: boolean;
  readonly role: 'main' | 'sub' | 'transition' | 'fold' | 'contact';
  readonly neighbors: readonly SkinZoneId[];
  /** Exposition solaire habituelle 0 … 1 et épaisseur cutanée relative (mm) : lues par le soleil, la vascularisation, la transmission. */
  readonly exposure: number; readonly thicknessMm: number;
}
const z = (id: SkinZoneId, theta: number, v: number, rt: number, rv: number, paired: boolean, role: Zone['role'], exposure: number, thicknessMm: number, neighbors: SkinZoneId[]): Zone => ({ id, theta, v, rt, rv, paired, role, exposure, thicknessMm, neighbors });
export const HEAD_ZONES: readonly Zone[] = [
  z('scalp', 0, 0.04, 120, 0.1, false, 'main', 0.2, 3, ['forehead', 'temple']),
  z('forehead', 0, 0.22, 52, 0.13, false, 'main', 0.95, 1.7, ['scalp', 'temple', 'glabella', 'brow']),
  z('glabella', 0, 0.35, 11, 0.05, false, 'fold', 0.9, 1.8, ['forehead', 'noseBridge', 'brow']),
  z('temple', 64, 0.36, 18, 0.11, true, 'transition', 0.7, 1.4, ['forehead', 'brow', 'cheekbone', 'ear']),
  z('brow', 23, 0.365, 20, 0.033, true, 'sub', 0.8, 1.8, ['forehead', 'lidUpper', 'glabella']),
  z('lidUpper', 24, 0.41, 15, 0.028, true, 'fold', 0.5, 0.5, ['brow', 'underEye', 'noseBridge']),
  z('underEye', 23, 0.49, 17, 0.038, true, 'transition', 0.6, 0.6, ['lidUpper', 'cheek', 'noseBridge']),
  z('noseBridge', 0, 0.49, 8, 0.1, false, 'main', 1, 1.4, ['glabella', 'noseTip', 'underEye', 'cheek']),
  z('noseTip', 0, 0.595, 9, 0.045, false, 'sub', 1, 2, ['noseBridge', 'ala', 'upperLip']),
  z('ala', 10, 0.615, 6, 0.033, true, 'sub', 0.8, 1.2, ['noseTip', 'cheek', 'upperLip']),
  z('cheek', 36, 0.585, 22, 0.105, true, 'main', 0.85, 2, ['underEye', 'ala', 'cheekbone', 'jaw', 'perioral']),
  z('cheekbone', 48, 0.525, 17, 0.06, true, 'sub', 0.95, 1.8, ['cheek', 'temple', 'ear']),
  z('upperLip', 0, 0.695, 14, 0.035, false, 'fold', 0.8, 1.6, ['noseTip', 'lips', 'perioral']),
  z('lips', 0, 0.765, 17, 0.038, false, 'contact', 0.8, 0.7, ['upperLip', 'perioral']),
  z('perioral', 0, 0.765, 27, 0.09, false, 'transition', 0.75, 1.6, ['lips', 'cheek', 'chin']),
  z('chin', 0, 0.91, 22, 0.085, false, 'main', 0.8, 2.2, ['perioral', 'jaw', 'neckFront']),
  z('jaw', 54, 0.85, 26, 0.08, true, 'transition', 0.55, 2, ['cheek', 'chin', 'ear', 'neckSide']),
  z('ear', 90, 0.52, 12, 0.11, true, 'sub', 0.85, 0.8, ['temple', 'cheekbone', 'jaw', 'neckSide']),
  z('neckFront', 0, 1.22, 36, 0.2, false, 'main', 0.45, 1.3, ['chin', 'neckSide']),
  z('neckSide', 62, 1.2, 28, 0.22, true, 'main', 0.55, 1.5, ['jaw', 'neckFront', 'nape', 'ear']),
  z('nape', 180, 1.14, 70, 0.22, false, 'main', 0.4, 2.4, ['neckSide', 'scalp']),
];
const ZONE_BY_ID = new Map(HEAD_ZONES.map((q) => [q.id, q]));
export const zoneOf = (id: SkinZoneId): Zone | undefined => ZONE_BY_ID.get(id);

const angDiff = (a: number, b: number): number => { let d = a - b; while (d > 180) d -= 360; while (d < -180) d += 360; return d; };
/** Poids doux (0 … 1) d'un point dans une région ; `side` limite une région paire à un côté (gauche = θ < 0). */
export function zoneWeight(p: SkinPoint, id: SkinZoneId, side: 'both' | 'left' | 'right' = 'both'): number {
  const q = ZONE_BY_ID.get(id);
  if (!q) return 0;
  if (side !== 'both' && (side === 'left') !== p.theta < 0) return 0;
  const th = q.paired ? Math.abs(p.theta) : p.theta;
  const d = Math.hypot(angDiff(th, q.theta) / q.rt, (p.v - q.v) / q.rv);
  if (d >= 1.35) return 0;
  const t = Math.min(1, Math.max(0, (1.35 - d) / 0.7));
  return t * t * (3 - 2 * t);
}
/** Poids GRADUEL (en cloche) pour les champs vasculaires : une rougeur n'a ni plateau ni bord. */
export function zoneSoft(p: SkinPoint, id: SkinZoneId): number {
  const q = ZONE_BY_ID.get(id);
  if (!q) return 0;
  const th = q.paired ? Math.abs(p.theta) : p.theta, a = angDiff(th, q.theta) / q.rt, b = (p.v - q.v) / q.rv, d2 = a * a + b * b;
  return d2 > 4 ? 0 : Math.exp(-1.5 * d2 * d2 * 0.5 - 0.5 * d2);
}
/** Exposition solaire d'un point (mélange des régions qui le couvrent) ; le dessous du menton et l'arrière de l'oreille restent protégés. */
export function exposureAt(p: SkinPoint): number {
  let w = 0, e = 0;
  for (const q of HEAD_ZONES) { const k = zoneWeight(p, q.id); if (k > 0) { w += k; e += k * q.exposure; } }
  const under = p.v > 1.0 && p.v < 1.14 && Math.abs(p.theta) < 45 ? 1 - Math.abs(p.v - 1.07) / 0.07 : 0;
  return Math.max(0, (w > 0 ? e / w : 0.5) - 0.4 * Math.max(0, under));
}
