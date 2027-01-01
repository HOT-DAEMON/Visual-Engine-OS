import { clamp, lerp, type P2 } from '../puff/kit';
import { band, tornSheen, type Sheet } from '../sheet/surface';
import { LQ, PLUM } from '../repr/palette-lacquer';
import { bez, lens, type Cubic } from './curves';
import type { Grad, Piece } from './paint';
import type { SweepHairSpec } from './spec';

/**
 * FINITION LUMIÈRE de la famille balayée (passe 53). Une grammaire commune, DEUX lois de reflet :
 *  - la NAPPE (grande surface) reçoit un reflet EN TRAVERS du flux, déchiré, qui suit la courbure du dôme ;
 *  - la MÈCHE (fine) reçoit un reflet LE LONG de son axe, sur le flanc éclairé, jamais une bande en travers.
 * Chaque loi a quatre réglages indépendants : intensité, largeur, dureté (bord net ↔ fondu) et distribution. `surfaces` dose les grands plans clairs ;
 * `curvature` / `torsion` font varier la valeur avec la géométrie de la mèche. Rien ici ne dépend de la teinte : les paliers gris suivent toute couleur.
 */
export interface SheenLaw { readonly intensity: number; readonly width: number; readonly hardness: number; readonly spread: number }
export interface SweepFinish { readonly surfaces: number; readonly sheet: SheenLaw; readonly lock: SheenLaw; readonly curvature: number; readonly torsion: number }
export interface FinishInput { readonly surfaces?: number; readonly sheet?: Partial<SheenLaw>; readonly lock?: Partial<SheenLaw>; readonly curvature?: number; readonly torsion?: number }

export const SWEEP_FINISH: SweepFinish = {
  surfaces: 1, curvature: 1, torsion: 1,
  sheet: { intensity: 1, width: 1.45, hardness: 1, spread: 0.6 },
  lock: { intensity: 1, width: 1, hardness: 0.7, spread: 0.5 },
};
const law = (d: SheenLaw, p: Partial<SheenLaw> = {}): SheenLaw => ({
  intensity: clamp(p.intensity ?? d.intensity, 0, 1.6), width: clamp(p.width ?? d.width, 0.3, 2), hardness: clamp(p.hardness ?? d.hardness, 0, 1), spread: clamp(p.spread ?? d.spread, 0, 1),
});
export const finishOf = (p: FinishInput = {}): SweepFinish => ({
  surfaces: clamp(p.surfaces ?? SWEEP_FINISH.surfaces, 0, 1.5), curvature: clamp(p.curvature ?? 1, 0, 2), torsion: clamp(p.torsion ?? 1, 0, 2),
  sheet: law(SWEEP_FINISH.sheet, p.sheet), lock: law(SWEEP_FINISH.lock, p.lock),
});

const grad = (y0: number, y1: number, stops: Grad['stops']): Grad => ({ a: [0, y0], b: [0, y1], stops });

/** GRANDS PLANS CLAIRS (réf. 05) : le dôme, la face externe du côté balayé sur toute sa hauteur, le bombé du S ; côté raie, la calotte et un lé de lumière renvoyée. */
export function lightPlanes(far: Sheet, near: Sheet, top: number, T: number, F: SweepFinish): Piece[] {
  const k = F.surfaces; if (k <= 0) return [];
  const a = (v: number): number => clamp(v * k, 0, 1);
  return [
    // côté balayé : dôme → face externe, d'un seul tenant, puis le bombé bas
    { kind: 'plane-dome', group: 'far/light', ring: band(far, 0.04, 1.75, 0.1, 0.66, 0.3, 0.55), grad: grad(top, 0.8, [[0, LQ.lit + 18, a(0.45)], [0.25, LQ.lit + 24, a(0.9)], [0.7, LQ.lit + 8, a(0.7)], [1, LQ.lit, 0]]) },
    { kind: 'plane-side', group: 'far/light', ring: band(far, 0.7, 2.86, 0.05, 0.46, 0.22, 0.45), grad: grad(0.1, T, [[0, LQ.lit + 14, 0], [0.18, LQ.lit + 14, a(0.95)], [0.55, LQ.lit + 6, a(0.9)], [0.82, LQ.lit, a(0.85)], [1, LQ.mid, 0]]) },
    { kind: 'plane-belly', group: 'far/light', ring: band(far, 2.05, 2.9, 0.14, 0.66, 0.35, 0.6), grad: grad(1.1, T, [[0, LQ.lit, 0], [0.35, LQ.lit + 22, a(0.8)], [0.75, LQ.lit + 6, a(0.6)], [1, LQ.mid, 0]]) },
    // côté raie : la calotte et le flanc restent lisibles, sans rivaliser avec le côté balayé
    { kind: 'plane-crown', group: 'near/light', ring: band(near, 0.04, 1.5, 0.12, 0.62, 0.35, 0.55), grad: grad(top, 0.8, [[0, LQ.lit + 14, a(0.5)], [0.3, LQ.lit + 8, a(0.8)], [0.7, LQ.lit, a(0.55)], [1, LQ.lit, 0]]) },
    { kind: 'plane-bounce', group: 'near/light', ring: band(near, 0.5, 2.7, 0.04, 0.3, 0.2, 0.5), grad: grad(0.2, T * 0.85, [[0, LQ.lit, 0], [0.2, LQ.lit, a(0.9)], [0.65, LQ.lit - 8, a(0.75)], [1, LQ.mid, 0]]) },
  ];
}

/** REFLET DE NAPPE : bords déchirés réglés par la dureté (fondu dessous quand elle baisse), éclats secondaires réglés par la distribution. */
export function sheetSheen(S: SweepHairSpec, far: Sheet, near: Sheet, arc: (k: number) => number, F: SweepFinish, g: () => number): Piece[] {
  const L = F.sheet; if (L.intensity <= 0) return [];
  const out: Piece[] = []; const op = (v: number): number => clamp(v * L.intensity, 0, 1);
  if (L.hardness < 1) for (const [w, o] of [[2.6, 0.16], [1.7, 0.24]] as const) {
    const du = S.shine * L.width * w;
    out.push({ kind: 'halo-soft', group: 'far/sheen', ring: band2(far, arc, du, 0.06, 0.92), gray: LQ.halo, opacity: op(o * (1.6 - L.hardness)) });
  }
  // mèche de lumière sous le reflet principal : un second éclat, plus court et plus bas (distribution)
  if (L.spread > 0.25) out.push({ kind: 'halo-second', group: 'far/sheen', ring: tornSheen(far, { v0: 0.12, v1: 0.12 + 0.5 * L.spread, u: (k) => arc(k) + 0.62, depth: S.shine * 0.55 * L.width, teeth: 3, spike: 0.13 * L.hardness }, g).ring, gray: LQ.halo, opacity: op(0.55) });
  if (L.spread > 0.75) out.push({ kind: 'halo-second', group: 'near/sheen', ring: tornSheen(near, { v0: 0.2, v1: 0.7, u: (k) => 0.62 - 0.12 * Math.sin(Math.PI * k), depth: S.shine * 0.55 * L.width, teeth: 3, spike: 0.1 * L.hardness }, g).ring, gray: LQ.halo, opacity: op(0.45) });
  return out;
}
/** Bande fondue en travers d'une nappe, centrée sur `u(k)`. */
function band2(S: Sheet, u: (k: number) => number, du: number, v0: number, v1: number): P2[] {
  const top: P2[] = []; const low: P2[] = [];
  for (let i = 0; i <= 20; i++) {
    const k = i / 20; const v = lerp(v0, v1, k); const w = du * Math.sin(Math.PI * (0.04 + 0.92 * k)) ** 0.7;
    const at = (x: number): P2 => { const j = Math.min(S.outer.length - 1, Math.max(0, Math.floor(x))); const a = bez(S.outer[j] as Cubic, clamp(x - j, 0, 1)); const b = bez(S.inner[j] as Cubic, clamp(x - j, 0, 1)); return [lerp(a[0], b[0], v), lerp(a[1], b[1], v)]; };
    top.push(at(Math.max(0, u(k) - w))); low.push(at(u(k) + w));
  }
  return [...top, ...low.reverse()];
}

/** REFLET DE MÈCHE : le long de l'axe, sur le flanc tourné vers la lumière ; fendu en traits quand la distribution augmente. */
export function lockSheen(spine: Cubic, width: number, towardLight: 1 | -1, F: SweepFinish, faint = 1): { ring: P2[]; opacity: number }[] {
  const L = F.lock; if (L.intensity <= 0) return [];
  const n = L.spread < 0.34 ? 1 : L.spread < 0.75 ? 2 : 3; const out: { ring: P2[]; opacity: number }[] = [];
  const cuts = n === 1 ? [[0.3, 0.86]] : n === 2 ? [[0.28, 0.68], [0.74, 0.9]] : [[0.24, 0.48], [0.54, 0.74], [0.8, 0.92]];
  const off = width * 0.2 * towardLight;
  const at = (u: number): P2 => { const p = bez(spine, u); const a = bez(spine, Math.max(0, u - 0.01)), b = bez(spine, Math.min(1, u + 0.01)); const m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; const h = off * (1 - u ** 2); return [p[0] + ((b[1] - a[1]) / m) * h, p[1] - ((b[0] - a[0]) / m) * h]; };
  for (const [u0, u1] of cuts as [number, number][]) {
    const c: Cubic = [at(u0), at(u0 + (u1 - u0) / 3), at(u0 + ((u1 - u0) * 2) / 3), at(u1)];
    const w = width * 0.14 * L.width * (n === 1 ? 1 : 0.85);
    out.push({ ring: lens(c, w, 1.1), opacity: clamp((0.3 + 0.3 * L.hardness) * L.intensity * faint, 0, 1) });
    if (L.hardness < 0.9) out.push({ ring: lens(c, w * (2.2 - L.hardness), 1.1), opacity: clamp(0.16 * L.intensity * faint, 0, 1) });
  }
  return out;
}

/**
 * VALEUR SELON LA COURBURE ET LA TORSION : le long de l'axe d'une mèche, le bombé tourné vers la lumière monte d'un palier ; passé une inflexion, la mèche se retourne et montre un envers plus sombre.
 * Les arrêts du dégradé sont les PROJECTIONS de points de l'axe : le modelé est attaché à la mèche, pas à l'écran.
 */
export function bentGrad(spine: Cubic, base: readonly (readonly [number, number])[], F: SweepFinish): Grad {
  const a = spine[0], b = spine[3]; const dx = b[0] - a[0], dy = b[1] - a[1]; const len2 = dx * dx + dy * dy || 1;
  const value = (u: number): number => { let i = 1; while (i < base.length - 1 && u > base[i]![0]) i++; const p = base[i - 1]!, q = base[i]!; const t = clamp((u - p[0]) / (q[0] - p[0] || 1), 0, 1); return p[1] === PLUM || q[1] === PLUM ? (t < 0.5 ? p[1] : q[1]) : lerp(p[1], q[1], t); };
  let first = 0; let last = 0; const stops: [number, number][] = [];
  for (let i = 0; i <= 8; i++) {
    const u = i / 8; const h = 0.02; const p = bez(spine, clamp(u, h, 1 - h)), o = bez(spine, clamp(u, h, 1 - h) - h), n = bez(spine, clamp(u, h, 1 - h) + h);
    const tx = (n[0] - o[0]) / (2 * h), ty = (n[1] - o[1]) / (2 * h), cx = (n[0] - 2 * p[0] + o[0]) / (h * h), cy = (n[1] - 2 * p[1] + o[1]) / (h * h);
    const speed = Math.hypot(tx, ty) || 1; const kappa = (tx * cy - ty * cx) / speed ** 3; const sign = Math.abs(kappa) < 0.15 ? 0 : Math.sign(kappa);
    if (sign && !first) first = sign; if (sign) last = sign;
    // normale du côté BOMBÉ (opposé au centre de courbure), lumière haute venant du côté droit
    const nx = (sign || 1) * (ty / speed), ny = (sign || 1) * (-tx / speed); const facing = nx * 0.5 - ny * 0.87;
    const bend = 26 * F.curvature * clamp(Math.abs(kappa) / 3, 0, 1) * facing; const twist = first && last !== first ? -18 * F.torsion : 0;
    const g = value(u); const proj = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len2, 0, 1);
    stops.push([Math.max(stops.length ? stops[stops.length - 1]![0] : 0, i === 8 ? 1 : proj), g === PLUM ? PLUM : Math.round(clamp(g + bend + twist, LQ.abyss, LQ.halo - 8))]);
  }
  return { a, b, stops, real: true };
}
