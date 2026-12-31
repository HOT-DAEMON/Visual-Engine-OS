import { parseHex } from '../../core/color';
import { gam, lin } from '../../relief/oklab';
import type { LightVector } from '../../lighting/light';
import { transmission, type SkinComposition } from './optics';
import type { SkinSample } from './compose';

/**
 * INTERACTION LUMIÈRE / SURFACE d'un point : rapport à appliquer à la peau déjà éclairée (albédo × relief × exposition) et lumière ajoutée
 * (reflets, lumières secondaires, transmission). Partagé par tous les moteurs : la même peau réagit de la même façon partout.
 */
export type Vec3 = readonly [number, number, number];
export interface SurfaceLight { readonly kind: 'fill' | 'rim' | 'bounce'; readonly dir: Vec3; readonly color: Vec3; readonly intensity: number; readonly trans: Vec3 }
export function surfaceLights(ls: readonly { kind: SurfaceLight['kind']; v: LightVector }[], comp: SkinComposition, translucency: number): SurfaceLight[] {
  const t = transmission(comp, 2.2);
  return ls.map(({ kind, v }) => {
    const color = parseHex(v.color).map((c) => c / 255) as [number, number, number];
    const peak = Math.max(t[0], t[1], t[2], 1e-6);
    return { kind, dir: [v.x, v.y, v.z], color, intensity: v.intensity, trans: [(t[0] / peak) * translucency, (Math.max(0, t[1]) / peak) * translucency, (Math.max(0, t[2]) / peak) * translucency] };
  });
}
export interface ShadeInput {
  readonly sample: SkinSample; readonly base: Vec3;
  /** Normale lisse et normale perturbée par le microrelief (repère écran : x droite, y bas, z vers l'observateur). */
  readonly n: Vec3; readonly nb: Vec3; readonly ao: number;
  readonly L: LightVector; readonly lights: readonly SurfaceLight[]; readonly thin: number; readonly exposure: number;
}
export const norm = (x: number, y: number, z: number): Vec3 => { const d = Math.hypot(x, y, z) || 1; return [x / d, y / d, z / d]; };
const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Ajoute une lumière en mode `screen` (jamais d'écrêtage). */
function put(add: [number, number, number], rgb: Vec3, v: number): void { for (let c = 0; c < 3; c++) add[c] = 1 - (1 - add[c]!) * (1 - Math.min(0.92, rgb[c]! * v)); }

export function shade(i: ShadeInput): { ratio: [number, number, number]; add: [number, number, number] } {
  const { sample: s, n, nb, L } = i, l: Vec3 = [L.x, L.y, L.z];
  const relief = Math.max(0.55, Math.min(1.45, 1 + 1.15 * (dot(nb, l) - dot(n, l)) * L.intensity - 0.55 * i.ao));
  const ev = 2 ** (i.exposure * 0.9), k = relief * (ev < 1 ? ev : 1) * (1 - 0.6 * s.ink);
  const ratio: [number, number, number] = [0, 0, 0], add: [number, number, number] = [0, 0, 0];
  for (let c = 0; c < 3; c++) {
    const b = Math.max(5, gam(i.base[c]!)), r = (gam(Math.max(0, s.albedo[c]!)) / b) * k, room = Math.max(0.01, 248 / b - 1);
    // Épaule douce : un éclaircissement (relief, dépigmentation) approche le blanc sans jamais l'atteindre.
    ratio[c] = r <= 1 ? r : 1 + room * (1 - Math.exp(-(r - 1) / room));
  }
  // Surexposition : ajoutée en `screen` (compression douce, les hautes lumières ne s'écrêtent jamais).
  if (ev > 1) for (let c = 0; c < 3; c++) add[c] = (1 - 1 / ev) * 0.55;
  if (s.gloss > 0 || s.glint > 0) {
    const H = norm(l[0], l[1], l[2] + 1), lc = parseHex(L.color).map((c) => c / 255) as [number, number, number];
    const gloss = s.gloss * Math.max(0, dot(n, H)) ** 14 * 0.34, glint = s.glint * (Math.max(0, dot(nb, H)) ** 60 * 0.95 + Math.max(0, dot(nb, H)) ** 8 * 0.1);
    put(add, lc, (gloss + glint) * L.intensity);
  }
  for (const q of i.lights) {
    const facing = Math.max(0, dot(nb, q.dir));
    // Lumière secondaire : teintée par l'albédo de la peau ; le contre-jour accroche les bords rasants.
    const albedo = i.base.map((c, j) => Math.min(1, lin(gam(c)) * ratio[j]! + 0.12)) as [number, number, number];
    if (q.kind === 'rim') {
      const edge = (1 - Math.max(0, n[2])) ** 2.2, side = Math.max(0, (n[0] * q.dir[0] + n[1] * q.dir[1]) / (Math.hypot(q.dir[0], q.dir[1]) || 1));
      put(add, q.color, q.intensity * edge * side * 1.25);
      if (i.thin > 0 && q.dir[2] < 0.35) put(add, [q.trans[0], q.trans[1], q.trans[2]], q.intensity * i.thin * 0.75);
    } else put(add, [q.color[0] * (0.35 + albedo[0]), q.color[1] * (0.35 + albedo[1]), q.color[2] * (0.35 + albedo[2])], q.intensity * facing * (q.kind === 'fill' ? 0.34 : 0.42));
  }
  return { ratio, add };
}
