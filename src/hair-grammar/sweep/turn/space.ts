import { clamp, lerp, type P2 } from '../../puff/kit';

/**
 * ESPACE CACHÉ DU DESSIN : la coiffure reste un dessin 2D (repère de la tête, unité H, s à droite, t vers le bas). Chaque point reçoit une PROFONDEUR qui n'est jamais peinte : elle sert seulement à savoir
 * où le point va quand la tête tourne. z est vers le lecteur. De face, sans rotation, (s, t) est inchangé : le dessin est exactement le dessin.
 */
export type V3 = readonly [number, number, number];
/** side +1 : moitié avant (le dessin de face) ; −1 : moitié arrière (le dessin du dos). */
export type Side = 1 | -1;

export interface HeadPose {
  readonly yaw?: number;       // > 0 : le visage va vers la droite de l'image (convention de `face/pose`)
  readonly pitch?: number;     // > 0 : le menton se lève
  readonly roll?: number;      // > 0 : sens horaire à l'écran
  readonly elevation?: number; // > 0 : caméra en plongée
  readonly azimuth?: number;   // > 0 : la caméra passe à droite
  readonly persp?: number;     // distance de la caméra en hauteurs de tête ; absent = orthographique
  readonly pivot?: V3;         // centre de rotation (défaut : centre de la tête)
}
export const HEAD_CENTRE: V3 = [0, 0.5, 0];
export const NECK_PIVOT: V3 = [0, 0.95, -0.05];

export type M3 = readonly number[];
const RAD = Math.PI / 180;
export const mul = (a: M3, b: M3): M3 => [0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => a[3 * i]! * b[j]! + a[3 * i + 1]! * b[3 + j]! + a[3 * i + 2]! * b[6 + j]!));
export const transpose = (m: M3): M3 => [m[0]!, m[3]!, m[6]!, m[1]!, m[4]!, m[7]!, m[2]!, m[5]!, m[8]!];
export const apply = (m: M3, p: V3): V3 => [m[0]! * p[0] + m[1]! * p[1] + m[2]! * p[2], m[3]! * p[0] + m[4]! * p[1] + m[5]! * p[2], m[6]! * p[0] + m[7]! * p[1] + m[8]! * p[2]];
export const applyT = (m: M3, p: V3): V3 => [m[0]! * p[0] + m[3]! * p[1] + m[6]! * p[2], m[1]! * p[0] + m[4]! * p[1] + m[7]! * p[2], m[2]! * p[0] + m[5]! * p[1] + m[8]! * p[2]];
const yawM = (a: number): M3 => { const c = Math.cos(a * RAD), s = Math.sin(a * RAD); return [c, 0, s, 0, 1, 0, -s, 0, c]; };
const pitchM = (a: number): M3 => { const c = Math.cos(a * RAD), s = Math.sin(a * RAD); return [1, 0, 0, 0, c, -s, 0, s, c]; };
const rollM = (a: number): M3 => { const c = Math.cos(a * RAD), s = Math.sin(a * RAD); return [c, -s, 0, s, c, 0, 0, 0, 1]; };
const elevM = (a: number): M3 => { const c = Math.cos(a * RAD), s = Math.sin(a * RAD); return [1, 0, 0, 0, c, s, 0, -s, c]; };

/** Rotation de la tête : lacet, puis tangage, puis roulis (axes du monde). */
export const headMatrix = (p: HeadPose): M3 => mul(rollM(p.roll ?? 0), mul(pitchM(p.pitch ?? 0), yawM(p.yaw ?? 0)));
/** Caméra : elle ne change ni la gravité ni la lumière. */
export const cameraMatrix = (p: HeadPose): M3 => mul(elevM(p.elevation ?? 0), yawM(-(p.azimuth ?? 0)));
export const isRest = (p: HeadPose): boolean => !p.yaw && !p.pitch && !p.roll && !p.elevation && !p.azimuth && !p.persp;

export const smooth = (x: number): number => { const k = clamp(x, 0, 1); return k * k * (3 - 2 * k); };

/** ENVELOPPE du dessin : à chaque hauteur, son bord gauche et son bord droit. La profondeur s'en déduit, donc la moitié avant et la moitié arrière se rejoignent exactement sur le contour dessiné. */
export interface Shell { readonly top: number; readonly bottom: number; readonly left: (t: number) => number; readonly right: (t: number) => number }
const STEP = 0.02;
export function shellOf(rings: readonly (readonly P2[])[]): Shell {
  const ts = rings.flatMap((r) => r.map((p) => p[1])); const top = Math.min(...ts); const bottom = Math.max(...ts);
  const n = Math.ceil((bottom - top) / STEP) + 1; const L: number[] = []; const R: number[] = [];
  for (let i = 0; i < n; i++) {
    const t = clamp(top + i * STEP, top + 0.002, bottom - 0.002); let lo = Infinity; let hi = -Infinity;
    for (const r of rings) for (let k = 0; k < r.length; k++) {
      const a = r[k]!, b = r[(k + 1) % r.length]!;
      if ((a[1] - t) * (b[1] - t) > 0 || a[1] === b[1]) continue;
      const x = a[0] + ((t - a[1]) / (b[1] - a[1])) * (b[0] - a[0]); lo = Math.min(lo, x); hi = Math.max(hi, x);
    }
    L.push(Number.isFinite(lo) ? lo : (L[i - 1] ?? 0)); R.push(Number.isFinite(hi) ? hi : (R[i - 1] ?? 0));
  }
  // lissage léger (les pointes de l'ourlet ne doivent pas faire des marches de profondeur)
  const soft = (a: number[]): number[] => { let v = a; for (let p = 0; p < 4; p++) v = v.map((x, i) => (i < 3 || i > v.length - 2 ? x : (v[i - 1]! + 2 * x + v[i + 1]!) / 4)); return v; };
  const l = soft(L), r = soft(R);
  const at = (a: number[]) => (t: number): number => { const x = clamp((t - top) / STEP, 0, n - 1.001); const i = Math.floor(x); return lerp(a[i]!, a[i + 1]!, x - i); };
  return { top, bottom, left: at(l), right: at(r) };
}

/**
 * Demi-largeur, centre et demi-profondeur de la section à la hauteur t. En haut : le crâne ; les côtés descendent ensuite À CÔTÉ du visage (moitié avant peu profonde : de profil le visage reste découvert) ;
 * derrière, le volume du crâne ; sous la mâchoire : un RIDEAU (large, peu profond).
 */
export function section(S: Shell, t: number, side: Side): { c: number; a: number; b: number } {
  const l = S.left(t), r = S.right(t); const a = Math.max(0.004, (r - l) / 2);
  // en haut la profondeur suit le DÔME du crâne (sinon le profil a des coins de boîte) ; en bas elle suit l'évasement du dessin (la nappe qui s'ouvre s'ouvre aussi de profil)
  const dome = t < 0.45 ? Math.sqrt(Math.max(0, 1 - ((0.45 - t) / (0.455 - S.top)) ** 2)) : 1;
  const skull = (side > 0 ? 0.43 : 0.54) * clamp(a / 0.22, 0, 1) * dome; const low = Math.min(side > 0 ? 0.3 : 0.42, 0.76 * a);
  const b = side > 0 ? lerp(lerp(skull, Math.min(0.25, a), smooth((t - 0.28) / 0.34)), low, smooth((t - 0.95) / 0.45)) : lerp(skull, low, smooth((t - 0.75) / 0.45));
  return { c: (l + r) / 2, a, b };
}
export function lift(S: Shell, p: P2, side: Side): V3 {
  const q = section(S, p[1], side); const u = clamp((p[0] - q.c) / q.a, -1, 1);
  return [p[0], p[1], side * q.b * Math.sqrt(1 - u * u)];
}
/** Normale extérieure (unitaire) de la surface cachée au point dessiné. */
export function normalAt(S: Shell, p: P2, side: Side): V3 {
  const q = section(S, p[1], side); const u = clamp((p[0] - q.c) / q.a, -1, 1); const k = Math.sqrt(Math.max(0, 1 - u * u));
  // surface x = c(t) + a(t)·u, z = ±b(t)·√(1 − u²) : produit vectoriel des deux tangentes, écrit sans division par √(1 − u²)
  const h = 0.07; const q0 = section(S, p[1] - h, side), q1 = section(S, p[1] + h, side);
  const dc = (q1.c - q0.c) / (2 * h), da = (q1.a - q0.a) / (2 * h), db = (q1.b - q0.b) / (2 * h);
  const nx = q.b * u, ny = -(q.b * u * (dc + da * u) + q.a * db * k * k), nz = side * q.a * k;
  const m = Math.hypot(nx, ny, nz) || 1; return [nx / m, ny / m, nz / m];
}

/** Projection (repère de la tête → écran, unités H). */
export function screenOf(pose: HeadPose, p: V3): { x: number; y: number; z: number } {
  const o = pose.pivot ?? HEAD_CENTRE; const q = apply(cameraMatrix(pose), [p[0] - o[0], p[1] - o[1], p[2] - o[2]]);
  const k = pose.persp ? pose.persp / Math.max(0.5, pose.persp - q[2]) : 1;
  return { x: o[0] + q[0] * k, y: o[1] + q[1] * k, z: q[2] };
}
