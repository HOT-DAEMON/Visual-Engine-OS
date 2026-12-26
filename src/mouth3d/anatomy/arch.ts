import { mulberry32 } from '../../core/prng';
import { FAMILIES } from '../../face/mouth/ext/dentition-families';
import { rad, v, type V3 } from '../math';
import { ToothSpec, type Mouth3D } from '../schema';
import { KINDS, LOWER, UPPER, type Kind } from './tooth-table';

/** Niveau du bord incisif supérieur sous le stomion, face vestibulaire des incisives, recouvrement et surplomb (mm). */
export const ARCH = { upperEdgeY: 2.2, frontZ: -10, overbite: 2.6, overjet: 2.4 } as const;

export interface Placed {
  readonly fdi: number; readonly pos: number; readonly kind: Kind; readonly upper: boolean; readonly side: -1 | 1;
  readonly w: number; readonly h: number; readonly t: number; readonly spec: ToothSpec;
  /** Centre de la section cervicale → bord : axe de l'arcade (tangente `tg`, normale vestibulaire `n`). */
  readonly c: V3; readonly tg: V3; readonly n: V3; readonly edgeY: number; readonly taper: number; readonly corner: number; readonly arc: number;
}
export interface Arch { readonly upper: boolean; readonly teeth: readonly Placed[]; readonly at: (arc: number) => { p: V3; tg: V3; n: V3 }; readonly reach: [number, number] }

/** Parabole d'arcade z = z0 − k·x² ; `at(arc)` paramètre par la longueur d'arc signée depuis la ligne médiane. */
function curve(upper: boolean): Arch['at'] {
  const k = upper ? 1 / 19 : 1 / 18, t0 = upper ? UPPER[0]![2] : LOWER[0]![2];
  const z0 = ARCH.frontZ - (upper ? 0 : ARCH.overjet) - t0 / 2;
  const xs: number[] = [0], ls: number[] = [0];
  for (let x = 0.25; x <= 40; x += 0.25) { xs.push(x); ls.push(ls[ls.length - 1]! + Math.hypot(0.25, k * (x * x - (x - 0.25) ** 2))); }
  return (arc) => {
    const a = Math.min(Math.abs(arc), ls[ls.length - 1]!), sg = arc < 0 ? -1 : 1;
    let i = 1; while (i < ls.length - 1 && ls[i]! < a) i++;
    const x = sg * (xs[i - 1]! + 0.25 * ((a - ls[i - 1]!) / (ls[i]! - ls[i - 1]!))), m = Math.hypot(1, 2 * k * x);
    const tg = v(1 / m, 0, (-2 * k * x) / m);
    return { p: v(x, 0, z0 - k * x * x), tg, n: v(-tg.z, 0, tg.x) };
  };
}

/** Place les 14 dents d'une arcade : la famille donne les proportions, `teeth.each[fdi]` surcharge une dent ; l'irrégularité est tirée par graine. */
export function arch(T: Mouth3D['teeth'], upper: boolean): Arch {
  const F = FAMILIES[T.family], N = FAMILIES.natural, dims = upper ? UPPER : LOWER, at = curve(upper);
  const teeth: Placed[] = [];
  const reach: [number, number] = [0, 0];
  for (const side of [-1, 1] as const) {
    const quad = upper ? (side < 0 ? 1 : 2) : side < 0 ? 4 : 3, rnd = mulberry32((T.seed ^ (quad * 0x9e3779b1)) >>> 0), j = (): number => (rnd() - 0.5) * 2;
    let cursor = upper ? T.diastema / 2 : 0;
    for (let pos = 1; pos <= (T.wisdom ? 8 : 7); pos++) {
      const fdi = quad * 10 + pos, kind = KINDS[pos - 1]!, [W, H, Th] = dims[pos - 1]!, J = { w: j(), h: j(), turn: j(), tip: j(), b: j(), e: j() };
      const o = T.each[String(fdi)] ?? {}, irr = Math.min(1, T.irregularity + (F.irregularity - N.irregularity));
      const spec = ToothSpec.parse({ ...o, wear: o.wear ?? T.wear, turn: (o.turn ?? 0) + 13 * irr * J.turn, tip: (o.tip ?? 0) + 8 * irr * J.tip, buccal: Math.max(-4, Math.min(4, (o.buccal ?? 0) + 1.1 * irr * J.b)), extrude: Math.max(-3, Math.min(3, (o.extrude ?? 0) + 0.8 * irr * J.e)) });
      const w = W * (F.w[kind] / N.w[kind]) * T.size * (1 + 0.28 * spec.width) * (1 + 0.1 * irr * J.w);
      const h = H * (F.h[kind] / N.h[kind]) ** 0.6 * T.size * (1 + 0.3 * spec.height) * (1 + 0.1 * irr * J.h);
      const gap = Math.max(-0.12, F.spacing - N.spacing) * w * 0.3;
      // Une dent tournée occupe plus (ou moins) de place sur l'arcade : la voisine est repoussée au lieu de la traverser.
      const th = Th * T.size * (1 + 0.3 * spec.thickness), turn = Math.abs(rad(spec.turn)), room = Math.max(0.92 * w, w * Math.cos(turn) + 0.45 * th * Math.sin(turn));
      const arc = side * (cursor + room / 2 + spec.shift), fr = at(arc);
      cursor += room + gap;
      const edgeY = upper ? ARCH.upperEdgeY - (pos === 2 ? 0.5 : 0) - (pos >= 4 ? 0.3 * (pos - 3) : 0) + spec.extrude : ARCH.upperEdgeY - ARCH.overbite + (pos >= 4 ? -0.3 * (pos - 3) : 0) - spec.extrude;
      teeth.push({ fdi, pos, kind, upper, side, w, h, t: th, spec, c: v(fr.p.x + fr.n.x * spec.buccal, 0, fr.p.z + fr.n.z * spec.buccal), tg: fr.tg, n: fr.n, edgeY, taper: Math.max(0, Math.min(1, F.taper + spec.point)), corner: Math.max(0, Math.min(1, F.corner + 0.5 * spec.corner)), arc });
    }
    reach[side < 0 ? 0 : 1] = side * cursor;
  }
  return { upper, teeth, at, reach };
}
