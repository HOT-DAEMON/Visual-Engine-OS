import { mulberry32 } from '../../core/prng';
import { add, clamp, cross, dot, len, lerp, mul, norm, sub, v, type V3 } from '../math';
import { grid, MAT, tube, type Mesh, type Vert } from '../mesh';
import type { Mouth3D } from '../schema';
import type { LipRig } from './lip-rig';
import type { SalivaState, Strand } from './saliva-motion';

export interface SalivaPlan { film: number; droplets: number; strings: number; pool: number; flow: number }
const STATES: Record<Mouth3D['saliva']['state'], SalivaPlan> = {
  dry: { film: 0, droplets: 0, strings: 0, pool: 0, flow: 0 }, light: { film: 0.32, droplets: 0, strings: 0, pool: 0, flow: 0 },
  wet: { film: 0.72, droplets: 5, strings: 0, pool: 0.15, flow: 0 }, pooling: { film: 0.82, droplets: 4, strings: 0, pool: 0.75, flow: 0 },
  strings: { film: 0.75, droplets: 3, strings: 3, pool: 0.2, flow: 0 }, drops: { film: 0.8, droplets: 20, strings: 0, pool: 0.25, flow: 0 },
  flowing: { film: 1, droplets: 10, strings: 2, pool: 0.7, flow: 0.8 },
};
export function salivaPlan(S: Mouth3D['saliva']): SalivaPlan {
  const b = STATES[S.state];
  return { film: S.film ?? b.film, droplets: S.droplets ?? b.droplets, strings: S.strings ?? b.strings, pool: S.pool ?? b.pool, flow: S.flow ?? b.flow };
}

/** Goutte : sphère étirée le long de la gravité, col effilé en amont. */
export function drop(name: string, c: V3, r: number, g: V3, stretch = 0.5): Mesh {
  const path = Array.from({ length: 9 }, (_, i) => add(c, mul(g, r * (1 + stretch) * ((i / 8) * 2 - 1))));
  return tube(name, path, (t) => r * Math.sqrt(Math.max(0.001, 1 - (2 * t - 1) ** 2)) * (1 - stretch * 0.55 * (1 - t)), { sides: 10 });
}

/**
 * Filament tendu de `a` à `b` : section ∝ 1/√longueur (volume conservé), plus fin au milieu (tension), flèche dans la composante de la gravité
 * perpendiculaire à l'axe ; au-delà de `breakLength` il ROMPT en deux larmes pendantes (elles obéissent à la gravité).
 */
export function filament(i: number, a: V3, b: V3, S: Mouth3D['saliva'], g: V3, motion?: Strand): Mesh[] {
  const d = sub(b, a), L = len(d);
  if (L < 1.2) return [];
  if (motion ? motion.broken : L > S.breakLength) {
    // Animé : les moignons se rétractent en une fraction de seconde puis disparaissent.
    const k = motion ? Math.exp(-motion.since / 0.18) : 1;
    if (motion && motion.since > 0.7) return [];
    const stub = (from: V3, n: number): Mesh[] => {
      const toward = n === 0 ? norm(d) : norm(mul(d, -1)), end = add(add(from, mul(toward, 2.2 * k)), mul(g, 3.6 * k + 0.4));
      return [tube(`stub-${i}-${n}`, [from, add(from, add(mul(toward, 1.4 * k), mul(g, 1.2 * k))), end], (t) => S.stringRadius * (1 - 0.65 * t)), drop(`bead-${i}-${n}`, end, S.stringRadius * 1.6, g)];
    };
    return [...stub(a, 0), ...stub(b, 1)];
  }
  const axis = norm(d), gp = sub(g, mul(axis, dot(g, axis))), sag = Math.min(L * 0.3, (S.breakLength - L) * 0.16 + 0.6);
  const bow = motion ? motion.off : mul(gp, sag), path = Array.from({ length: 17 }, (_, k) => { const t = k / 16; return add(add(a, mul(d, t)), mul(bow, 4 * t * (1 - t))); });
  const r = S.stringRadius * Math.sqrt(7 / (7 + L));
  return [tube(`string-${i}`, path, (t) => r * (0.5 + 1.25 * (2 * t - 1) ** 4)), ...(L > S.breakLength * 0.55 ? [drop(`string-bead-${i}`, path[9]!, r * 1.9, g)] : [])];
}

/** Ancres d'un filament : haut sur la lèvre, l'arcade ou le voile ; bas sur la lèvre, la langue ou l'arcade. `null` = pas d'écart à cet endroit. */
export function strandEnds(S: Mouth3D['saliva'], C: SalivaContext, s: number, t: number): { a: V3; b: V3; gap: number } {
  const R = C.rig, c = R.at(s), ct = R.at(t), k = Math.abs((s + t) * 3.7) % 1;
  const tongue = C.tongue[Math.floor(C.tongue.length * (0.72 + 0.2 * k))]!;
  const a = S.stringAnchor === 'teeth' ? C.upperEdge(c.x) : S.stringAnchor === 'palate' ? v(c.x * 0.55, -13, -34 - 8 * k) : v(c.x, c.yU - 0.3, c.zU - 1.5);
  const b = S.stringAnchor === 'teeth' ? C.lowerEdge(ct.x) : S.stringAnchor === 'tongue' || S.stringAnchor === 'palate' ? tongue : v(ct.x, ct.yL + 0.3, ct.zL - 1.5);
  return { a, b, gap: c.yL - c.yU };
}

export interface SalivaContext { rig: LipRig; surfaces: Mesh[]; tongue: V3[]; upperEdge: (x: number) => V3; lowerEdge: (x: number) => V3; /** Cote de la peau POSÉE (menton mobile compris). */ skinZ: (x: number, y: number) => number }

export function salivaMeshes(q: Mouth3D, C: SalivaContext, g: V3, live?: SalivaState): Mesh[] {
  const S = q.saliva, P = salivaPlan(S), rnd = mulberry32(S.seed), out: Mesh[] = [], R = C.rig;
  if (live) live.strands.forEach((f, i) => { const e = strandEnds(S, C, f.s, f.t); if (e.gap >= 1.5) out.push(...filament(i, e.a, e.b, S, g, f)); });
  else for (let i = 0; i < P.strings; i++) {
    const s = ((i + 0.5) / P.strings) * 1.3 - 0.65 + (rnd() - 0.5) * 0.25, e = strandEnds(S, C, s, clamp(s + (rnd() - 0.5) * 0.3, -0.8, 0.8));
    if (e.gap >= 1.5) out.push(...filament(i, e.a, e.b, S, g));
  }
  // Gouttes aux emplacements CHOISIS, puis gouttes animées (elles glissent et tombent).
  const onLip = (s: number, t: number, r: number): V3 => {
    const c = R.at(s), y = c.yL + c.tL * Math.min(1, t) + Math.max(0, t - 1) * 9, lip = c.zL + c.pL * (t < 1 ? Math.sin(Math.PI * Math.min(0.95, 0.15 + 0.7 * t)) : 0.55);
    // Passé le liseré, la goutte ADHÈRE à la peau et suit le menton au lieu de flotter devant lui.
    return v(c.x, y, lerp(lip, C.skinZ(c.x, y), clamp((t - 0.85) / 0.35, 0, 1)) + r * 0.6);
  };
  S.dropletsAt.forEach((d, i) => out.push(drop(`droplet-at-${i}`, onLip(d.s, d.t, d.size), d.size, g, 0.35)));
  live?.drips.forEach((d, i) => out.push(drop(`drip-${i}`, onLip(d.s, d.slide, d.size), d.size, g, Math.min(0.9, 0.25 + d.speed * 0.05))));
  // Gouttelettes posées sur la lèvre inférieure et les dents.
  const hosts = C.surfaces.filter((m) => m.name === 'lip-lower' || (m.name.startsWith('tooth-') && m.tag % 10 <= 2));
  for (let i = 0, tries = 0; !live && i < P.droplets && hosts.length && tries < P.droplets * 30; tries++) {
    const h = hosts[rnd() < 0.7 ? 0 : Math.floor(rnd() * hosts.length)]!, k = Math.floor(rnd() * h.P.length);
    const n = h.N[k]!, uv = h.UV[k]!;
    if (n.z < 0.25 || uv[1] < 0.2 || uv[1] > 0.8 || Math.abs(h.P[k]!.x) > R.halfW * 0.75) continue;
    const r = S.dropletSize * (0.45 + 0.7 * rnd() ** 2);
    out.push(drop(`droplet-${i++}`, add(h.P[k]!, mul(n, r * 0.45)), r, g, 0.25 + 0.3 * rnd()));
  }
  // Accumulation : nappe HORIZONTALE (perpendiculaire à la gravité, quelle que soit la pose) au plancher de la bouche.
  if (P.pool > 0.01) {
    const gl = norm(live?.level ?? g), c = v(0, 12.5 + R.gap * 0.55 - 5.5 * P.pool, -27), a = norm(cross(gl, v(0, 0, 1))), b = norm(cross(a, gl));
    const rows: Vert[][] = Array.from({ length: 5 }, (_, i) => Array.from({ length: 24 }, (_, j) => {
      const r = 0.05 + (i / 4) * 0.95, f = (j / 24) * 2 * Math.PI, p = add(c, add(mul(a, 17 * r * Math.cos(f)), mul(b, 12 * r * Math.sin(f))));
      return { p, u: j / 24, v: r, occ: 0.7 };
    }));
    out.push(grid('pool', MAT.saliva, rows, () => add(c, mul(gl, 20)), { wrap: true }));
    // Seconde nappe dans le VESTIBULE inférieur, entre la lèvre et les incisives, quand la bouche déborde.
    if (P.pool > 0.4) {
      const lip = R.at(0), path = Array.from({ length: 13 }, (_, k) => { const s = (k / 6 - 1) * 0.55, t = R.at(s); return v(t.x, t.yL - 0.4 - 1.2 * (P.pool - 0.4), t.zL - 1.6); });
      if (lip.yL - lip.yU > 1.5) out.push(tube('pool-vestibule', path, (t) => 0.25 + 1.5 * (P.pool - 0.4) * Math.sin(Math.PI * clamp(t, 0.02, 0.98))));
    }
  }
  // Écoulement : filet partant de la lèvre inférieure, qui suit la gravité sur la peau puis forme une goutte.
  if (P.flow > 0.01) {
    const s = (rnd() < 0.5 ? -1 : 1) * 0.58, c = R.at(s), path: V3[] = [v(c.x, c.yL, c.zL + 1)];
    let p = v(c.x, c.yL + 1.5, c.zL + c.pL * 0.9);
    const L = 4 + 24 * P.flow;
    for (let k = 0; k <= 14; k++) {
      path.push(p);
      const next = add(p, mul(g, L / 14));
      const onSkin = lerp(c.zL + c.pL, C.skinZ(next.x, next.y) + 0.5, clamp((next.y - c.yL) / Math.max(1, c.tL), 0, 1));
      p = v(next.x + (rnd() - 0.5) * 0.5, next.y, g.y > 0.5 ? onSkin : next.z);
    }
    out.push(tube('rivulet', path, (t) => 0.35 + 0.55 * t * t), drop('drip', add(p, mul(g, 0.8)), 1.3, g));
  }
  return out;
}
