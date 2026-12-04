import { describe, expect, it } from 'vitest';
import { project, type View } from '../src/hair-grammar/head';
import { poseOf, projectPose, qConj, qFromTo, qMul, qNorm, qRelative, qRotate, qSlerp, turnsOf, xApply, xChain, yawSweep, QID, XID, type Quat } from '../src/hair-grammar/structure/quat';
import { v3, type V3 } from '../src/hair-grammar/vec';

/** Quaternions et poses (docs/HAIR-EXTRACTION-METHOD.md, règle 5) : même convention que `head.project` (régression à 1e-9), ±360° sans perte de l'angle demandé, composition sans singularité, transformations hiérarchiques. */
const PTS: V3[] = [v3(0.1, -0.3, 0.4), v3(-0.45, 0.2, -0.1), v3(0.3, 0.5, 0.5), v3(0, 0, 0), v3(0.7, -0.8, -0.6)];
const close = (a: V3, b: V3, tol = 1e-9): void => { expect(Math.abs(a.x - b.x)).toBeLessThan(tol); expect(Math.abs(a.y - b.y)).toBeLessThan(tol); expect(Math.abs(a.z - b.z)).toBeLessThan(tol); };
const rotM = (q: Quat): number[][] => { const cols = [v3(1, 0, 0), v3(0, 1, 0), v3(0, 0, 1)].map((e) => qRotate(q, e)); return [[cols[0]!.x, cols[1]!.x, cols[2]!.x], [cols[0]!.y, cols[1]!.y, cols[2]!.y], [cols[0]!.z, cols[1]!.z, cols[2]!.z]]; };

describe('équivalence avec head.project (roulis nul)', () => {
  it('même (x, y, profondeur) pour une grille de lacets et tangages, y compris ±360°, ±720° et tangage ±90°', () => {
    const view: View = { yaw: 0, pitch: 0, s: 109.5, tx: 78, ty: 91.2 };
    for (const yaw of [-720, -360, -180, -90, -37.5, 0, 12, 45, 90, 180, 270, 360, 720]) for (const pitch of [-90, -30, 0, 2.7, 45, 90]) for (const p of PTS) {
      const a = project({ ...view, yaw, pitch }, p); const b = projectPose(poseOf(yaw, pitch), view, p);
      expect(Math.abs(a.x - b.x)).toBeLessThan(1e-9); expect(Math.abs(a.y - b.y)).toBeLessThan(1e-9); expect(Math.abs(a.d - b.d)).toBeLessThan(1e-9);
    }
  });
});

describe('angles demandés, tours, continuité', () => {
  it('turnsOf conserve l\'angle demandé, réduit à ]−180, 180] et compte les tours', () => {
    expect(turnsOf(360)).toEqual({ requested: 360, wrapped: 0, turns: 1 }); expect(turnsOf(-360)).toEqual({ requested: -360, wrapped: 0, turns: -1 });
    expect(turnsOf(180).wrapped).toBe(180); expect(turnsOf(-180).wrapped).toBe(180); expect(turnsOf(450)).toEqual({ requested: 450, wrapped: 90, turns: 1 }); expect(turnsOf(-270).wrapped).toBe(90);
  });
  it('poseOf garde les angles demandés ; 360° et 0° donnent la même rotation mais PAS le même nombre de tours', () => {
    const a = poseOf(0); const b = poseOf(360); const c = poseOf(-720, 30, 15);
    expect(b.yaw.requested).toBe(360); expect(b.yaw.turns).toBe(1); expect(a.yaw.turns).toBe(0); expect(c.yaw.requested).toBe(-720); expect(c.pitch.requested).toBe(30); expect(c.roll.requested).toBe(15);
    for (const p of PTS) close(qRotate(a.q, p), qRotate(b.q, p));
  });
  it('un balayage −360° → +360° est continu (aucun saut de rotation) et monotone en angle déroulé : 2 tours complets', () => {
    const seq = yawSweep(-360, 360, 721);
    expect(seq[0]!.yaw.requested).toBe(-360); expect(seq[720]!.yaw.requested).toBe(360);
    for (let i = 1; i < seq.length; i++) { expect(seq[i]!.yaw.requested).toBeGreaterThan(seq[i - 1]!.yaw.requested); const a = qRotate(seq[i - 1]!.q, v3(0, 0, 1)); const b = qRotate(seq[i]!.q, v3(0, 0, 1)); expect(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)).toBeLessThan(0.02); }
    expect(seq.reduce((n, p, i) => (i && p.yaw.turns !== seq[i - 1]!.yaw.turns ? n + 1 : n), 0)).toBe(2);   // −1 → 0 → 1 : deux franchissements de ±180°
  });
  it('slerp entre q(0°) et q(360°) est l\'identité partout : c\'est pourquoi les séquences passent par l\'angle déroulé', () => {
    const q0 = poseOf(0).q; const q1 = poseOf(360).q; for (const t of [0.25, 0.5, 0.75]) close(qRotate(qSlerp(q0, q1, t), v3(1, 0, 0)), v3(1, 0, 0));
  });
});

describe('composition sans singularité', () => {
  it('R = Rz·Rx·Ry : le quaternion composé redonne la matrice composée (roulis non nul)', () => {
    const yaw = 33; const pitch = 21; const roll = -17; const a = (d: number): number => (d * Math.PI) / 180;
    const Ry = [[Math.cos(a(yaw)), 0, Math.sin(a(yaw))], [0, 1, 0], [-Math.sin(a(yaw)), 0, Math.cos(a(yaw))]];
    const Rx = [[1, 0, 0], [0, Math.cos(a(pitch)), -Math.sin(a(pitch))], [0, Math.sin(a(pitch)), Math.cos(a(pitch))]];
    const Rz = [[Math.cos(a(roll)), -Math.sin(a(roll)), 0], [Math.sin(a(roll)), Math.cos(a(roll)), 0], [0, 0, 1]];
    const mul = (A: number[][], B: number[][]): number[][] => A.map((r) => [0, 1, 2].map((j) => r[0]! * B[0]![j]! + r[1]! * B[1]![j]! + r[2]! * B[2]![j]!));
    const M = mul(Rz, mul(Rx, Ry)); const Q = rotM(poseOf(yaw, pitch, roll).q);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) expect(Math.abs(M[i]![j]! - Q[i]![j]!)).toBeLessThan(1e-12);
  });
  it('à tangage ±90° (singularité des angles d\'Euler) la rotation reste continue et orthonormée, sans NaN', () => {
    for (const pitch of [89.99, 90, 90.01, -90]) { const q = poseOf(40, pitch, 10).q; expect(Math.hypot(q.w, q.x, q.y, q.z)).toBeCloseTo(1, 12); for (const p of PTS) { const r = qRotate(q, p); expect(Number.isFinite(r.x + r.y + r.z)).toBe(true); expect(Math.hypot(r.x, r.y, r.z)).toBeCloseTo(Math.hypot(p.x, p.y, p.z), 12); } }
    const a = qRotate(poseOf(40, 89.99, 10).q, v3(0.3, 0.2, 0.9)); const b = qRotate(poseOf(40, 90.01, 10).q, v3(0.3, 0.2, 0.9)); expect(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)).toBeLessThan(1e-3);
  });
  it('qFromTo envoie a sur b (y compris antiparallèles) ; conj est l\'inverse ; qRelative recompose', () => {
    for (const [a, b] of [[v3(1, 0, 0), v3(0, 1, 0)], [v3(0, 0, 1), v3(0, 0, -1)], [v3(0.3, -0.2, 0.9), v3(-0.5, 0.4, 0.1)]] as const) { const q = qFromTo(a, b); const la = Math.hypot(a.x, a.y, a.z); const lb = Math.hypot(b.x, b.y, b.z); close(qRotate(q, v3(a.x / la, a.y / la, a.z / la)), v3(b.x / lb, b.y / lb, b.z / lb), 1e-7); }
    const q = poseOf(20, 30, 40).q; for (const p of PTS) close(qRotate(qMul(q, qConj(q)), p), p);
    const parent = poseOf(25, -10, 5).q; const child = poseOf(60, 10, 0).q; const rel = qRelative(child, parent); for (const p of PTS) close(qRotate(qMul(rel, parent), p), qRotate(qNorm(child), p), 1e-9);
  });
});

describe('transformations hiérarchiques (translation + rotation, locale puis globale)', () => {
  it('identité ; rotation autour d\'un pivot laisse le pivot en place ; translation s\'ajoute', () => {
    for (const p of PTS) close(xApply(XID, p), p);
    const piv = v3(0.2, -0.1, 0.3); const x = { t: v3(0, 0, 0), q: poseOf(70, 20, 0).q, pivot: piv }; close(xApply(x, piv), piv); const y = { ...x, t: v3(0.1, 0.2, 0.3) }; close(xApply(y, piv), v3(piv.x + 0.1, piv.y + 0.2, piv.z + 0.3));
  });
  it('la chaîne est associative : appliquer (enfant, puis parent) = composer les deux ; la rotation du parent entraîne l\'enfant', () => {
    const child = { t: v3(0.05, 0, 0), q: poseOf(10, 5, 0).q }; const parent = { t: v3(0, 0.1, 0), q: poseOf(30, 0, 0).q, pivot: v3(0, 0, 0.2) };
    for (const p of PTS) close(xChain([parent, child], p), xApply(parent, xApply(child, p)));
    const root = v3(0.1, 0.1, 0.4); const w = xChain([parent, XID], root); expect(Math.hypot(w.x - root.x, w.y - root.y, w.z - root.z)).toBeGreaterThan(0.01);
    expect(QID.w).toBe(1);
  });
});
