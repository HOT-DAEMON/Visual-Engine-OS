import { prng } from '../vec';
import type { V3 } from '../sweep/turn/space';
import { HEAD_METERS, type World } from './spaces';

/**
 * CHAMP DE VENT 3D, dans le repère du MONDE, en m/s. Ce module ne donne qu'une VITESSE d'air en un point et à un instant ; l'accélération subie par un cheveu est calculée à part (`aero.ts`) et dépend de sa propre vitesse.
 *  - vent de base (toute direction) ; - rafales LOCALISÉES (sphère, durée, déplacement) ; - turbulence SPATIALE : somme de modes de Fourier à divergence nulle (Kraichnan), emportée par le vent moyen.
 */
export interface Gust { readonly center: World; readonly radius: number; readonly velocity: V3; readonly start: number; readonly duration: number; readonly travel?: V3 /* m/s */ }
export interface Turbulence { readonly strength: number /* m/s, écart type */; readonly scale?: number /* taille des plus grands tourbillons, H */; readonly rate?: number /* Hz, évolution propre */; readonly seed?: number }
export interface WindSpec { readonly velocity?: V3; readonly gusts?: readonly Gust[]; readonly turbulence?: Turbulence }

/** D'où vient le vent, vu par un personnage de face : `front` souffle du visage vers la nuque, `below` monte. */
export type WindFrom = 'left' | 'right' | 'front' | 'back' | 'below' | 'above';
const TOWARD: Record<WindFrom, V3> = { left: [1, 0, 0], right: [-1, 0, 0], front: [0, 0, -1], back: [0, 0, 1], below: [0, -1, 0], above: [0, 1, 0] };
export const windFrom = (from: WindFrom, speed: number): V3 => TOWARD[from].map((c) => c * speed) as unknown as V3;
/** Vent oblique : azimut 0 = vers le lecteur, 90 = vers la droite de l'image ; élévation > 0 = ascendant. */
export function windToward(azimuthDeg: number, elevationDeg: number, speed: number): V3 {
  const a = (azimuthDeg * Math.PI) / 180, e = (elevationDeg * Math.PI) / 180;
  return [speed * Math.cos(e) * Math.sin(a), -speed * Math.sin(e), speed * Math.cos(e) * Math.cos(a)];
}

interface Mode { readonly k: V3; readonly amp: V3; readonly w: number; readonly phase: number }
const MODES = 24;
const cache = new Map<string, readonly Mode[]>();
function modesOf(t: Turbulence): readonly Mode[] {
  const key = `${t.seed ?? 1} ${t.scale ?? 1} ${t.rate ?? 1.2}`; let m = cache.get(key);
  if (m) return m;
  const g = prng((t.seed ?? 1) * 7919 + 17); const scale = t.scale ?? 1; const raw: Mode[] = [];
  const unit = (): V3 => { const z = g() * 2 - 1, a = g() * 2 * Math.PI, r = Math.sqrt(1 - z * z); return [r * Math.cos(a), r * Math.sin(a), z]; };
  let power = 0;
  for (let i = 0; i < MODES; i++) {
    const f = 2 ** ((3 * i) / (MODES - 1));                                   // trois octaves de tailles de tourbillons
    const n = unit(), d = unit(); const k = (2 * Math.PI * f) / scale;
    const c: V3 = [n[1] * d[2] - n[2] * d[1], n[2] * d[0] - n[0] * d[2], n[0] * d[1] - n[1] * d[0]];   // polarisation ⟂ k ⇒ divergence nulle
    const l = Math.hypot(...c) || 1; const a = f ** (-5 / 6);                  // spectre de Kolmogorov (énergie ∝ k^-5/3)
    raw.push({ k: [n[0] * k, n[1] * k, n[2] * k], amp: [(c[0] / l) * a, (c[1] / l) * a, (c[2] / l) * a], w: 2 * Math.PI * (t.rate ?? 1.2) * f ** (2 / 3) * (0.6 + 0.8 * g()), phase: g() * 2 * Math.PI });
    power += (a * a) / 2;
  }
  const norm = Math.sqrt(3 / power);                                            // écart type 1 par composante
  m = raw.map((q) => ({ ...q, amp: [q.amp[0] * norm, q.amp[1] * norm, q.amp[2] * norm] as V3 }));
  cache.set(key, m); return m;
}

const smooth = (x: number): number => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };
/** Part d'une rafale présente au point et à l'instant donnés (0..1) : montée et chute sur 30 % de la durée, bord doux sur la moitié du rayon. */
export function gustAt(g: Gust, p: World, time: number): number {
  const u = (time - g.start) / g.duration; if (u <= 0 || u >= 1) return 0;
  const travel = g.travel ?? [0, 0, 0]; const dt = time - g.start;
  const d = Math.hypot(...[0, 1, 2].map((i) => p[i]! - g.center[i]! - (travel[i]! * dt) / HEAD_METERS) as [number, number, number]);
  return smooth(u / 0.3) * smooth((1 - u) / 0.3) * smooth((g.radius - d) / (0.5 * g.radius));
}

/** VITESSE de l'air (m/s, monde) au point `p` (H) et à l'instant `time` (s). */
export function airVelocity(spec: WindSpec | undefined, p: World, time: number): V3 {
  if (!spec) return [0, 0, 0];
  const v = [...(spec.velocity ?? [0, 0, 0])] as [number, number, number];
  for (const g of spec.gusts ?? []) { const w = gustAt(g, p, time); if (w > 0) for (let i = 0; i < 3; i++) v[i] = v[i]! + w * g.velocity[i]!; }
  const t = spec.turbulence;
  if (t && t.strength > 0) {
    const mean = spec.velocity ?? [0, 0, 0];                                    // turbulence « gelée » emportée par le vent moyen (hypothèse de Taylor)
    const x = [0, 1, 2].map((i) => p[i]! - (mean[i]! * time) / HEAD_METERS) as [number, number, number];
    for (const m of modesOf(t)) { const c = Math.cos(m.k[0] * x[0] + m.k[1] * x[1] + m.k[2] * x[2] + m.w * time + m.phase) * t.strength; for (let i = 0; i < 3; i++) v[i] = v[i]! + m.amp[i]! * c; }
  }
  return v;
}
