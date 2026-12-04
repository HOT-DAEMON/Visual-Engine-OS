import type { V3 } from '../vec';

/**
 * QUATERNIONS, POSE DE TÊTE ET TRANSFORMATIONS HIÉRARCHIQUES (docs/HAIR-EXTRACTION-METHOD.md, règle 5). Rien de tel n'existait dans la grammaire : `head.ts` ne connaît que lacet + tangage en Euler, sans roulis.
 *
 * Convention (identique à `head.project`, vérifiée par test à 1e-9) : repère de tête x droite, y BAS, z AVANT ; matrices de rotation standard Ry(lacet), Rx(tangage), Rz(roulis) ; ordre `R = Rz(roulis)·Rx(tangage)·Ry(lacet)`
 * (le lacet est appliqué en premier, dans la tête ; le roulis en dernier, dans la caméra). Le roulis nul redonne EXACTEMENT `project`.
 *
 * ±360° : un quaternion ne distingue pas 0° de 360° (double couverture + identification des tours). Pour « conserver les angles demandés », une pose garde l'angle DEMANDÉ non réduit (`requested`) à côté du quaternion
 * (`q`, composition sans singularité) : toute interpolation d'une séquence multi-tours se fait sur l'angle déroulé, jamais par `slerp` entre q(0°) et q(360°) (identité → aucun mouvement).
 */
export interface Quat { readonly w: number; readonly x: number; readonly y: number; readonly z: number }
export const QID: Quat = { w: 1, x: 0, y: 0, z: 0 };
const rad = (d: number): number => (d * Math.PI) / 180;

export const qNorm = (a: Quat): Quat => { const l = Math.hypot(a.w, a.x, a.y, a.z) || 1; return { w: a.w / l, x: a.x / l, y: a.y / l, z: a.z / l }; };
export const qMul = (a: Quat, b: Quat): Quat => ({ w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z, x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y, y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x, z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w });
export const qConj = (a: Quat): Quat => ({ w: a.w, x: -a.x, y: -a.y, z: -a.z });
export const qFromAxisAngle = (axis: V3, angleRad: number): Quat => { const l = Math.hypot(axis.x, axis.y, axis.z) || 1; const s = Math.sin(angleRad / 2) / l; return { w: Math.cos(angleRad / 2), x: axis.x * s, y: axis.y * s, z: axis.z * s }; };
/** Rotation de `v` par `q` (q v q*), sans allouer de quaternion intermédiaire. */
export function qRotate(q: Quat, v: V3): V3 {
  const tx = 2 * (q.y * v.z - q.z * v.y); const ty = 2 * (q.z * v.x - q.x * v.z); const tz = 2 * (q.x * v.y - q.y * v.x);
  return { x: v.x + q.w * tx + (q.y * tz - q.z * ty), y: v.y + q.w * ty + (q.z * tx - q.x * tz), z: v.z + q.w * tz + (q.x * ty - q.y * tx) };
}
export const qDot = (a: Quat, b: Quat): number => a.w * b.w + a.x * b.x + a.y * b.y + a.z * b.z;
/** Interpolation sphérique par le chemin le PLUS COURT (q et −q sont la même rotation). */
export function qSlerp(a: Quat, b0: Quat, t: number): Quat {
  let d = qDot(a, b0); const b = d < 0 ? { w: -b0.w, x: -b0.x, y: -b0.y, z: -b0.z } : b0; d = Math.abs(d);
  if (d > 0.9995) return qNorm({ w: a.w + t * (b.w - a.w), x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y), z: a.z + t * (b.z - a.z) });
  const th = Math.acos(d); const s = Math.sin(th); const k0 = Math.sin((1 - t) * th) / s; const k1 = Math.sin(t * th) / s;
  return { w: k0 * a.w + k1 * b.w, x: k0 * a.x + k1 * b.x, y: k0 * a.y + k1 * b.y, z: k0 * a.z + k1 * b.z };
}
/** Rotation de `a` vers `b` (vecteurs non nuls) : le plus petit arc. Antiparallèles : demi-tour autour d'un axe perpendiculaire quelconque (pas de singularité). */
export function qFromTo(a: V3, b: V3): Quat {
  const la = Math.hypot(a.x, a.y, a.z) || 1; const lb = Math.hypot(b.x, b.y, b.z) || 1; const u = { x: a.x / la, y: a.y / la, z: a.z / la }; const v = { x: b.x / lb, y: b.y / lb, z: b.z / lb };
  const d = u.x * v.x + u.y * v.y + u.z * v.z;
  if (d < -0.999999) { const ax = Math.abs(u.x) < 0.9 ? { x: 1, y: 0, z: 0 } : { x: 0, y: 1, z: 0 }; const c = { x: u.y * ax.z - u.z * ax.y, y: u.z * ax.x - u.x * ax.z, z: u.x * ax.y - u.y * ax.x }; return qFromAxisAngle(c, Math.PI); }
  return qNorm({ w: 1 + d, x: u.y * v.z - u.z * v.y, y: u.z * v.x - u.x * v.z, z: u.x * v.y - u.y * v.x });
}

/** Angle demandé (non réduit) + sa forme réduite à ]−180, 180] et le nombre de tours. */
export interface Turns { readonly requested: number; readonly wrapped: number; readonly turns: number }
export function turnsOf(deg: number): Turns { const w = ((((deg + 180) % 360) + 360) % 360) - 180; const wrapped = w === -180 ? 180 : w; return { requested: deg, wrapped, turns: Math.round((deg - wrapped) / 360) }; }

/** Pose de tête : angles DEMANDÉS conservés, quaternion composé sans angle d'Euler. */
export interface HeadPose { readonly yaw: Turns; readonly pitch: Turns; readonly roll: Turns; readonly q: Quat }
export function poseOf(yawDeg: number, pitchDeg = 0, rollDeg = 0): HeadPose {
  const qy = qFromAxisAngle({ x: 0, y: 1, z: 0 }, rad(yawDeg)); const qx = qFromAxisAngle({ x: 1, y: 0, z: 0 }, rad(pitchDeg)); const qz = qFromAxisAngle({ x: 0, y: 0, z: 1 }, rad(rollDeg));
  return { yaw: turnsOf(yawDeg), pitch: turnsOf(pitchDeg), roll: turnsOf(rollDeg), q: qNorm(qMul(qz, qMul(qx, qy))) };
}
/** Séquence de lacets de `fromDeg` à `toDeg` (angle DÉROULÉ interpolé linéairement : −360 → +360 fait deux tours complets, sans saut). */
export function yawSweep(fromDeg: number, toDeg: number, n: number, pitchDeg = 0, rollDeg = 0): HeadPose[] {
  return Array.from({ length: n }, (_, i) => poseOf(fromDeg + ((toDeg - fromDeg) * i) / Math.max(1, n - 1), pitchDeg, rollDeg));
}

/** Vue orthographique d'une pose : même échelle / translation que `head.View`. `d` = profondeur (grand = proche de la caméra). */
export interface PoseView { readonly s: number; readonly tx: number; readonly ty: number }
export function projectPose(pose: HeadPose, view: PoseView, p: V3): { readonly x: number; readonly y: number; readonly d: number } { const r = qRotate(pose.q, p); return { x: view.tx + view.s * r.x, y: view.ty + view.s * r.y, d: r.z }; }

/** Transformation locale d'une mèche (ou d'un groupe, d'une région) : rotation PUIS translation, autour du pivot `pivot` (défaut : l'origine du parent). Identité par défaut. */
export interface Xform { readonly t: V3; readonly q: Quat; readonly pivot?: V3 }
export const XID: Xform = { t: { x: 0, y: 0, z: 0 }, q: QID };
export function xApply(x: Xform, p: V3): V3 {
  const c = x.pivot ?? { x: 0, y: 0, z: 0 }; const r = qRotate(x.q, { x: p.x - c.x, y: p.y - c.y, z: p.z - c.z });
  return { x: r.x + c.x + x.t.x, y: r.y + c.y + x.t.y, z: r.z + c.z + x.t.z };
}
/** Chaîne hiérarchique : `chain[0]` = racine (coiffure), dernière = mèche. Application de la mèche vers la racine (la transformation du parent s'applique APRÈS celle de l'enfant). */
export function xChain(chain: readonly Xform[], p: V3): V3 { let r = p; for (let i = chain.length - 1; i >= 0; i--) r = xApply(chain[i] as Xform, r); return r; }
/** Rotation relative d'un enfant à son parent : q_enfant = q_rel · q_parent ⇒ q_rel = q_enfant · q_parent⁻¹. */
export const qRelative = (child: Quat, parent: Quat): Quat => qNorm(qMul(child, qConj(parent)));
