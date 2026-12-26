import { mulberry32 } from '../../core/prng';
import { add, clamp, dot, len, mul, norm, sub, v, type V3 } from '../math';

/**
 * SALIVE DANS LE TEMPS. Simulation déterministe (mêmes images, même graine → même résultat), indépendante de la cadence grâce aux sous-pas.
 * Filament : le milieu est une masse sur ressort amorti (inertie quand les ancres bougent, flèche dans la gravité), il fatigue, ROMPT, ses moignons se
 * rétractent, et il ne se reforme que lorsque les lèvres se touchent. Gouttes : elles glissent, quittent la lèvre, tombent. Nappe : elle ballotte.
 */
export interface Strand { readonly s: number; readonly t: number; readonly age: number; readonly broken: boolean; readonly since: number; readonly off: V3; readonly vel: V3; readonly mid: V3 | null }
export interface Drip { readonly s: number; readonly slide: number; readonly speed: number; readonly size: number; readonly cycle: number }
export interface SalivaState { readonly time: number; readonly strands: readonly Strand[]; readonly drips: readonly Drip[]; readonly level: V3; readonly levelVel: V3 }

export interface Anchors { readonly ends: (s: number, t: number) => { a: V3; b: V3; gap: number } | null; readonly g: V3; readonly breakLength: number; readonly seed: number; readonly strings: number; readonly droplets: number; readonly dropletSize: number; readonly film: number }

const zero = v(0, 0, 0), H = 1 / 240;
const spring = (x: V3, vel: V3, target: V3, dt: number, hz: number, zeta: number): [V3, V3] => {
  const w = 2 * Math.PI * hz; let p = x, q = vel;
  for (let left = dt; left > 1e-9; left -= H) { const h = Math.min(H, left); q = add(q, mul(sub(mul(sub(target, p), w * w), mul(q, 2 * zeta * w)), h)); p = add(p, mul(q, h)); }
  return [p, q];
};

export function salivaStart(A: Anchors): SalivaState {
  const rnd = mulberry32(A.seed);
  const strands = Array.from({ length: A.strings }, (_, i): Strand => { const s = ((i + 0.5) / A.strings) * 1.3 - 0.65 + (rnd() - 0.5) * 0.2; return { s, t: clamp(s + (rnd() - 0.5) * 0.3, -0.8, 0.8), age: 0, broken: false, since: 0, off: zero, vel: zero, mid: null }; });
  const drips = Array.from({ length: A.droplets }, (): Drip => ({ s: (rnd() - 0.5) * 1.4, slide: rnd() * 0.7, speed: 0, size: A.dropletSize * (0.5 + 0.8 * rnd() ** 2), cycle: 0 }));
  return { time: 0, strands, drips, level: A.g, levelVel: zero };
}

/** Avance la salive de `dt` secondes vers la pose décrite par les ancres. */
export function salivaStep(S: SalivaState, A: Anchors, dt: number): SalivaState {
  const strands = S.strands.map((f): Strand => {
    const e = A.ends(f.s, f.t);
    if (!e || A.film <= 0) return { ...f, broken: true, since: 9, off: zero, vel: zero, mid: null };
    const d = sub(e.b, e.a), L = len(d), mid = mul(add(e.a, e.b), 0.5);
    // Lèvres en contact : le film se ressoude, un filament neuf pourra s'étirer.
    if (e.gap < 1.1) return { ...f, age: 0, broken: false, since: 0, off: zero, vel: zero, mid };
    if (f.broken) return { ...f, since: f.since + dt, mid };
    const age = f.age + dt;
    if (L > A.breakLength * (1 - Math.min(0.35, age * 0.06))) return { ...f, age, broken: true, since: 0, off: zero, vel: zero, mid };
    const axis = norm(d), gp = sub(A.g, mul(axis, dot(A.g, axis))), sag = Math.min(L * 0.3, Math.max(0, A.breakLength - L) * 0.16 + 0.6);
    // Inertie : le milieu reste en retard sur le déplacement des ancres.
    const lag = f.mid ? add(f.off, mul(sub(f.mid, mid), 0.7)) : mul(gp, sag);
    const [off, vel] = spring(lag, f.vel, mul(gp, sag), dt, 4.5, 0.32);
    return { ...f, age, off, vel, mid };
  });
  const rnd = mulberry32((A.seed ^ Math.round((S.time + dt) * 1000)) >>> 0);
  const drips = S.drips.map((p): Drip => {
    // Une grosse goutte pèse plus que la tension qui la retient : elle accélère.
    const speed = p.speed + (p.slide > 1 ? 60 : 0.35 * p.size * p.size * Math.max(0, A.g.y)) * dt, slide = p.slide + speed * dt * (p.slide > 1 ? 0.12 : 1);
    return slide > 1.7 || A.film <= 0 ? { s: (rnd() - 0.5) * 1.4, slide: 0.1 + 0.25 * rnd(), speed: 0, size: p.size, cycle: p.cycle + 1 } : { ...p, speed, slide };
  });
  const [level, levelVel] = spring(S.level, S.levelVel, A.g, dt, 2.2, 0.22);
  return { time: S.time + dt, strands, drips, level, levelVel };
}
