import type { HeadPose, V3 } from '../sweep/turn/space';
import { aroundHead, dragImpulse } from './aero';
import type { HairSource, Target } from './source';
import { headState, worldToLocal, headToWorld, localToHead, GRAVITY, type HeadState, type Local, type World } from './spaces';
import { airVelocity, type WindSpec } from './wind';

/**
 * DYNAMIQUE PERSISTANTE. L'état (positions et vitesses des fils dans le monde) passe d'une image à la suivante : c'est là que vit l'inertie. Schéma à petits pas (XPBD « small steps ») :
 * gravité du monde moins gravité déjà contenue dans la cible, traînée de l'air, rappel implicite vers la cible, liens entre fils, longueurs inextensibles (Follow-The-Leader avec correction de vitesse), collision avec la tête.
 * Pas fixe et aucun tirage : la même suite d'entrées redonne exactement les mêmes états.
 */
export interface FrameInput { readonly time: number; readonly pose: HeadPose; /** déplacement de la tête dans le monde, H */ readonly position?: V3; readonly wind?: WindSpec }
export interface SimState { readonly time: number; readonly input: FrameInput; readonly x: Float64Array; readonly v: Float64Array }
export interface SimOptions { readonly substep?: number; readonly damping?: number; readonly link?: number }

const SUBSTEP = 1 / 240;
const DAMPING = 0.25;       // taux d'amortissement du rappel (sous-amorti : la chevelure dépasse un peu puis se pose)
const LINK = 0.04;          // part de l'écart entre fils voisins reprise à chaque pas (plus fort, un souffle local entraîne toute la rangée)
const FTL = 0.9;            // correction de vitesse du Follow-The-Leader
const BEND = 0.35;          // raideur de flexion : l'écart à la cible reste LISSE le long du fil (sans elle un fil comprimé se plisse en zigzag)
/** Volume de la tête et cou, en `hair_local` (le même que le mannequin et la retombée dessinée). */
const HEAD_C: V3 = [0, 0.47, -0.02], HEAD_R: V3 = [0.34, 0.47, 0.38], NECK_R = 0.17, NECK_Z = -0.05;
/** Rayon de la sphère que l'air contourne, H. */
const FLOW_R = 0.42;

export interface Layout { readonly offset: readonly number[]; readonly size: number }
export function layoutOf(src: HairSource): Layout { const offset: number[] = []; let size = 0; for (const c of src.chains) { offset.push(size); size += c.rest.length; } return { offset, size }; }

function flat(t: Target, position: V3, size: number): Float64Array {
  const out = new Float64Array(size * 3); let i = 0;
  for (const c of t.chains) for (const p of c) { out[i++] = p[0] + position[0]; out[i++] = p[1] + position[1]; out[i++] = p[2] + position[2]; }
  return out;
}

/** Première image : la chevelure est posée sur sa cible, immobile. */
export function initSim(src: HairSource, input: FrameInput): SimState {
  const { offset, size } = layoutOf(src); const t = src.target(input.pose);
  const x = flat(t, input.position ?? [0, 0, 0], size);
  // tête NON droite dès la première image : un fil retourné pile à la verticale resterait en équilibre instable ; un écart infime et reproductible le laisse choisir un côté
  if (Math.hypot(t.carried[0] - GRAVITY[0], t.carried[1] - GRAVITY[1], t.carried[2] - GRAVITY[2]) > 1e-6) {
    src.chains.forEach((c, ci) => { for (let j = 1; j < c.rest.length; j++) { const i = offset[ci]! + j; x[3 * i] = x[3 * i]! + 1e-4 * j; x[3 * i + 2] = x[3 * i + 2]! + 1e-4 * j * (ci % 2 ? -1 : 1); } });
  }
  return { time: input.time, input, x, v: new Float64Array(size * 3) };
}

const mix = (a: number | undefined, b: number | undefined, k: number): number => (a ?? 0) + ((b ?? 0) - (a ?? 0)) * k;
/** Pose intermédiaire : angles interpolés NON repliés (un tour complet reste un tour complet). */
const between = (a: HeadPose, b: HeadPose, k: number): HeadPose => ({ ...b, yaw: mix(a.yaw, b.yaw, k), pitch: mix(a.pitch, b.pitch, k), roll: mix(a.roll, b.roll, k) });
const samePose = (a: HeadPose, b: HeadPose): boolean => (a.yaw ?? 0) === (b.yaw ?? 0) && (a.pitch ?? 0) === (b.pitch ?? 0) && (a.roll ?? 0) === (b.roll ?? 0) && a.pivot === b.pivot;

/** « Rayon » d'un point par rapport à la tête (1 = en surface). */
function radius(l: Local): number { return Math.hypot((l[0] - HEAD_C[0]) / HEAD_R[0], (l[1] - HEAD_C[1]) / HEAD_R[1], (l[2] - HEAD_C[2]) / HEAD_R[2]); }
/** Repousse hors de la tête et du cou, sans jamais exiger plus que ce que la cible elle-même respecte (le dessin au repos reste intact). */
function collide(h: HeadState, p: World, target: World): World {
  const l = worldToLocal(h, p); const tl = worldToLocal(h, target);
  const r = radius(l), floor = Math.min(1, radius(tl));
  if (r < floor && r > 1e-6) { const k = floor / r; return headToWorld(h, localToHead(h, [HEAD_C[0] + (l[0] - HEAD_C[0]) * k, HEAD_C[1] + (l[1] - HEAD_C[1]) * k, HEAD_C[2] + (l[2] - HEAD_C[2]) * k])); }
  if (l[1] > 0.9 && l[1] < 1.3) {
    const n = Math.hypot(l[0], l[2] - NECK_Z), min = Math.min(NECK_R, Math.hypot(tl[0], tl[2] - NECK_Z));
    if (n < min && n > 1e-6) return headToWorld(h, localToHead(h, [(l[0] * min) / n, l[1], NECK_Z + ((l[2] - NECK_Z) * min) / n]));
  }
  return p;
}

/** Avance l'état jusqu'à `input.time`. L'état reçu n'est pas modifié. */
export function stepSim(src: HairSource, state: SimState, input: FrameInput, o: SimOptions = {}): SimState {
  const span = input.time - state.time; if (!(span > 0)) return state;
  const { offset, size } = layoutOf(src);
  const n = Math.max(1, Math.ceil(span / (o.substep ?? SUBSTEP) - 1e-9)); const h = span / n;
  const zeta = o.damping ?? DAMPING, link = o.link ?? LINK;
  const x = Float64Array.from(state.x), v = Float64Array.from(state.v);
  const prev = new Float64Array(size * 3), fix = new Float64Array(size * 3);
  const from = state.input.position ?? [0, 0, 0], to = input.position ?? [0, 0, 0];
  let pose = state.input.pose; let target = src.target(pose); let position: V3 = from; let tx = flat(target, position, size);
  const get = (a: Float64Array, i: number): V3 => [a[3 * i]!, a[3 * i + 1]!, a[3 * i + 2]!];
  const set = (a: Float64Array, i: number, p: V3): void => { a[3 * i] = p[0]; a[3 * i + 1] = p[1]; a[3 * i + 2] = p[2]; };
  for (let s = 1; s <= n; s++) {
    const k = s / n; const now = between(state.input.pose, input.pose, k); const time = state.time + k * span;
    position = [mix(from[0], to[0], k), mix(from[1], to[1], k), mix(from[2], to[2], k)];
    const prevTx = tx;
    if (!samePose(now, pose)) { pose = now; target = src.target(pose); }
    tx = flat(target, position, size);
    const head = headState(pose, position);
    const centre = headToWorld(head, localToHead(head, HEAD_C as Local));
    const net: V3 = [GRAVITY[0] - target.carried[0], GRAVITY[1] - target.carried[1], GRAVITY[2] - target.carried[2]];
    fix.fill(0);
    // 1. forces et prédiction
    src.chains.forEach((c, ci) => {
      const o0 = offset[ci]!;
      set(x, o0, get(tx, o0)); set(v, o0, [(tx[3 * o0]! - prevTx[3 * o0]!) / h, (tx[3 * o0 + 1]! - prevTx[3 * o0 + 1]!) / h, (tx[3 * o0 + 2]! - prevTx[3 * o0 + 2]!) / h]);
      for (let j = 1; j < c.rest.length; j++) {
        const i = o0 + j; const p = get(x, i), q = get(x, i - 1);
        let vel: V3 = [v[3 * i]! + h * net[0], v[3 * i + 1]! + h * net[1], v[3 * i + 2]! + h * net[2]];
        const air = aroundHead(airVelocity(input.wind, p as World, time), [(p[0] - centre[0]) / FLOW_R, (p[1] - centre[1]) / FLOW_R, (p[2] - centre[2]) / FLOW_R]);
        const d = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) || 1;
        const push = dragImpulse(air, vel, [(p[0] - q[0]) / d, (p[1] - q[1]) / d, (p[2] - q[2]) / d], h);
        vel = [vel[0] + push[0], vel[1] + push[1], vel[2] + push[2]];
        set(v, i, vel); set(prev, i, p);
        // 2. rappel vers la cible, implicite (XPBD, conformité 1/ω²) : stable quelle que soit la raideur
        const w = 2 * Math.PI * c.hz[j]!; const a = 1 / (w * w * h * h);
        set(x, i, [0, 1, 2].map((e) => { const y = p[e]! + h * vel[e]!; return y + (tx[3 * i + e]! - y) / (1 + a); }) as unknown as V3);
      }
    });
    // 3. cohésion entre fils voisins : l'écart revient à celui de la cible
    for (const [ca, ja, cb, jb] of src.links) {
      const a = offset[ca]! + ja, b = offset[cb]! + jb; const wa = ja === 0 ? 0 : 1, wb = jb === 0 ? 0 : 1; if (!wa && !wb) continue;
      for (let e = 0; e < 3; e++) {
        const off = (x[3 * b + e]! - tx[3 * b + e]!) - (x[3 * a + e]! - tx[3 * a + e]!); const m = (link * off) / (wa + wb);
        x[3 * a + e] = x[3 * a + e]! + wa * m; x[3 * b + e] = x[3 * b + e]! - wb * m;
      }
    }
    // 4. flexion : chaque écart rejoint la moyenne de ses voisins (courbure de la cible conservée)
    src.chains.forEach((c, ci) => {
      const o0 = offset[ci]!;
      for (let j = 1; j + 1 < c.rest.length; j++) {
        const i = o0 + j;
        for (let e = 0; e < 3; e++) {
          const at = (m: number): number => x[3 * m + e]! - tx[3 * m + e]!;
          x[3 * i + e] = x[3 * i + e]! + BEND * ((at(i - 1) + at(i + 1)) / 2 - at(i));
        }
      }
    });
    // 5. longueurs (de la racine vers la pointe) puis collision
    src.chains.forEach((c, ci) => {
      const o0 = offset[ci]!;
      for (let j = 1; j < c.rest.length; j++) {
        const i = o0 + j; const p = get(x, i), q = get(x, i - 1), a = get(tx, i - 1), b = get(tx, i);
        const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const d = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
        let y: V3 = d > 1e-9 ? [q[0] + ((p[0] - q[0]) * len) / d, q[1] + ((p[1] - q[1]) * len) / d, q[2] + ((p[2] - q[2]) * len) / d] : b;
        // collision, puis longueur rétablie sur la direction corrigée, puis collision : la mèche glisse sur la tête sans s'étirer
        y = collide(head, y as World, b as World);
        const m = Math.hypot(y[0] - q[0], y[1] - q[1], y[2] - q[2]); if (m > 1e-9) y = collide(head, [q[0] + ((y[0] - q[0]) * len) / m, q[1] + ((y[1] - q[1]) * len) / m, q[2] + ((y[2] - q[2]) * len) / m], b as World);
        set(fix, i, [y[0] - p[0], y[1] - p[1], y[2] - p[2]]); set(x, i, y);
      }
      // 6. vitesses, puis amortissement RELATIF à la cible (il ne freine pas le mouvement d'ensemble de la tête)
      for (let j = 1; j < c.rest.length; j++) {
        const i = o0 + j; const w = 2 * Math.PI * c.hz[j]!; const keep = Math.exp(-2 * zeta * w * h);
        for (let e = 0; e < 3; e++) {
          const raw = (x[3 * i + e]! - prev[3 * i + e]!) / h - (j + 1 < c.rest.length ? (FTL * fix[3 * (i + 1) + e]!) / h : 0);
          const vt = (tx[3 * i + e]! - prevTx[3 * i + e]!) / h; v[3 * i + e] = vt + (raw - vt) * keep;
          if (!Number.isFinite(v[3 * i + e]!)) { v[3 * i + e] = 0; x[3 * i + e] = tx[3 * i + e]!; }
        }
      }
    });
  }
  return { time: input.time, input, x, v };
}

/** Points simulés et points cibles, fil par fil (monde, déplacement de la tête compris). */
export function chainsOf(src: HairSource, state: SimState): { readonly points: World[][]; readonly target: World[][] } {
  const { offset } = layoutOf(src); const pos = state.input.position ?? [0, 0, 0]; const t = src.target(state.input.pose);
  return {
    points: src.chains.map((c, ci) => c.rest.map((_, j) => { const i = offset[ci]! + j; return [state.x[3 * i]!, state.x[3 * i + 1]!, state.x[3 * i + 2]!] as World; })),
    target: t.chains.map((c) => c.map((p) => [p[0] + pos[0], p[1] + pos[1], p[2] + pos[2]] as World)),
  };
}
