import type { SkinSurfaceDetail, Scar } from '../../schema';
import { cells, clamp01, fbm, hash, noise3, smooth } from './noise';
import { curve, near, wrinkleCurves, type Curve } from './curves';
import { sOf, tOf, zoneWeight, type SkinPoint } from './chart';
import type { StyleProfile } from './style';

/** RELIEF (mm, + saillant) : pores, microrelief, rides, écailles, cicatrices. Aucune couleur ici : un relief n'est pas un trait sombre. */
export interface ReliefField {
  /** `ink` 0 … 1 : creux franc (rides) pour les styles graphiques et l'occlusion ; `gloss` : surface lissée (cicatrice). */
  readonly at: (p: SkinPoint, s: number, t: number) => { h: number; ao: number };
  readonly wrinkleInk: (s: number, t: number) => number;
  readonly empty: boolean;
}
export const scarCurve = (sc: Scar, seed: number): Curve => {
  const s0 = sOf(sc.theta), t0 = tOf(sc.v), a = (sc.angleDeg * Math.PI) / 180, L = sc.lengthMm, pts: [number, number][] = [];
  const wob = sc.kind === 'irregular' ? 0.14 : sc.kind === 'wide' ? 0.07 : 0.025;
  for (let i = 0; i <= 10; i++) { const u = i / 10 - 0.5, n = wob * L * noise3(i * 0.9, seed, 0, 31); pts.push([s0 + Math.cos(a) * L * u - Math.sin(a) * n, t0 + Math.sin(a) * L * u + Math.cos(a) * n]); }
  return curve(pts, sc.widthMm * (sc.kind === 'wide' ? 2.4 : 1) * 0.6, 1);
};
const PORE_ZONES = [['noseTip', 1.3], ['ala', 1.3], ['noseBridge', 1.1], ['cheek', 1], ['chin', 0.9], ['forehead', 0.75]] as const;

export function reliefField(sf: SkinSurfaceDetail, style: StyleProfile, expression: ReadonlyMap<string, number>, mmPerPx: number, seed: number): ReliefField {
  // Rides : permanentes (âge) et d'expression (états) sur les mêmes courbes anatomiques ; la plus profonde l'emporte.
  const perm = sf.wrinkles.depth, sets = new Map<string, number>();
  if (perm > 0) for (const id of sf.wrinkles.sets ?? ['forehead', 'glabella', 'crowsFeet', 'underEye', 'nasolabial', 'marionette', 'neckRings']) sets.set(id, perm);
  for (const [id, v] of expression) sets.set(id, Math.max(sets.get(id) ?? 0, v));
  const wr = [...sets].flatMap(([id, d]) => (d > style.wrinkleMin ? wrinkleCurves(id, seed).map((c) => ({ c, d })) : []));
  const scars = sf.scars.map((sc, i) => ({ sc, c: scarCurve(sc, seed + i) }));
  // Niveau de détail : un détail sous ~1 px disparaît progressivement (jamais de bruit ni de scintillement).
  const poreVis = style.pores * smooth(0.8, 2, sf.pores.diameterMm / mmPerPx) * (sf.pores.density > 0 ? 1 : 0);
  const microVis = style.micro * sf.microrelief * smooth(1, 2.5, 2.8 / mmPerPx);
  const scaleVis = sf.scales * smooth(1, 2.5, 4 / mmPerPx);
  const wrinkleInk = (s: number, t: number): number => {
    let k = 0;
    for (const { c, d } of wr) { const n = near(c, s, t); if (!n) continue; const taper = Math.sin(Math.PI * clamp01(0.06 + 0.88 * n.u)); k = Math.max(k, d * c.d * taper * Math.exp(-((n.d / Math.max(c.w * taper, 1.1 * mmPerPx)) ** 2))); }
    return k;
  };
  return {
    empty: wr.length === 0 && scars.length === 0 && poreVis <= 0 && microVis <= 0 && scaleVis <= 0,
    wrinkleInk,
    at: (p, s, t) => {
      let h = 0, ao = 0;
      if (poreVis > 0) {
        let w = 0;
        for (const [z, k] of PORE_ZONES) w = Math.max(w, zoneWeight(p, z) * k);
        if (w > 0) {
          const d = sf.pores.diameterMm, sp = (d * 2.6) / (0.55 + 0.9 * sf.pores.density), c = cells(s / sp, t / sp, seed + 5), r = d * 0.5 * (0.6 + 0.8 * c.id), q = (c.d1 * sp) / r;
          if (q < 1.3 && c.id < 0.35 + 0.65 * sf.pores.density) { const bowl = Math.max(0, 1 - (q / 1.3) ** 2) * w * poreVis; h -= bowl * d * (0.12 + 0.4 * sf.pores.depth); ao += bowl * (0.05 + 0.2 * sf.pores.depth); }
        }
      }
      if (microVis > 0) h += microVis * (0.09 * fbm(s / 2.8, t / 2.8, 0, seed + 9, 3) + 0.03 * fbm(s / 1.1, t / 1.1, 0, seed + 10, 2)) * (1 - zoneWeight(p, 'lips'));
      if (scaleVis > 0) { const c = cells(s / 4.2, t / 3.6, seed + 12), edge = 1 - smooth(0.02, 0.2, c.d2 - c.d1); h += scaleVis * (-0.55 * edge + 0.35 * (1 - c.d1)); ao += scaleVis * edge * 0.28; }
      for (const { c, d } of wr) {
        const n = near(c, s, t);
        if (!n) continue;
        const taper = Math.sin(Math.PI * clamp01(0.06 + 0.88 * n.u)), x = n.d / Math.max(c.w * taper, 0.9 * mmPerPx), k = d * c.d * taper * style.relief;
        h += k * (-0.85 * Math.exp(-x * x) + 0.18 * Math.exp(-((x - 1.9) ** 2)));
        ao += k * 0.2 * Math.exp(-x * x * 1.6);
      }
      for (const { sc, c } of scars) {
        const n = near(c, s, t);
        if (!n) continue;
        const x = n.d / Math.max(c.w, 0.8 * mmPerPx), body = Math.exp(-x * x) * clamp01(Math.sin(Math.PI * clamp01(0.04 + 0.92 * n.u)) * 2.2), young = 1 - sc.age;
        const amp = sc.kind === 'hypertrophic' ? 1.7 : sc.kind === 'atrophic' ? -1 : sc.kind === 'retractile' ? -0.8 : sc.kind === 'flat' ? 0.05 : 0.3 + 0.25 * young;
        h += amp * body * style.relief * (0.8 + 0.4 * noise3(n.u * 9, hash(seed, sc.lengthMm | 0), 0, 7));
        // Rétractile : la peau voisine est tirée en petits plis perpendiculaires.
        if (sc.kind === 'retractile' && x < 6) h += 0.3 * Math.sin(n.u * 38) * Math.exp(-((x - 2.5) ** 2) / 4) * clamp01(1 - x / 6) * style.relief;
      }
      return { h, ao: clamp01(ao) };
    },
  };
}
