import type { Assembly } from '../assemble';
import { ARCH } from '../anatomy/arch';
import type { Placed } from '../anatomy/arch';
import { LOWER, UPPER } from '../anatomy/tooth-table';
import { check, type Check } from './geometry';

/** Normes adultes. Les rapports dentaires ne sont contrôlés que sur la famille naturelle non retouchée (les familles stylisées s'en écartent par choix). */
export function checkAnatomy(A: Assembly): Check[] {
  const q = A.q, c = A.rig.at(0), teeth = [...A.arches.upper.teeth, ...A.arches.lower.teeth];
  const out: Check[] = [
    check('anatomy', 'largeur-intercommissurale-mm', A.rig.halfW * 2, 24, 92),
    check('anatomy', 'ouverture-interincisive-mm', A.jaw.drop + ARCH.overbite, 0, 56),
    check('anatomy', 'rotation-condylienne-deg', A.jaw.angleDeg, -1, 30),
    check('anatomy', 'epaisseur-levre-a-la-commissure-mm', A.rig.at(1).tU + A.rig.at(1).tL, 0, 0.01),
    check('anatomy', 'rapport-levre-inf-sur-sup', c.tL / Math.max(0.01, c.tU), 0.6, 2.6),
    check('anatomy', 'nombre-de-dents', teeth.filter((t) => !t.spec.missing).length, 20, q.teeth.wisdom ? 32 : 28),
  ];
  // Philtrum et nez (gros plan) : proportions du tiers inférieur de la face.
  const rest = A.lips.border.upper[A.lips.border.upper.length >> 1]!;
  if (A.nose) {
    out.push(check('anatomy', 'longueur-philtrum-mm', rest.y - A.nose.baseY, 4, 24));
    out.push(check('anatomy', 'largeur-nez-sur-bouche', (2 * A.nose.halfAlar) / q.lips.width, 0.45, 1.05));
  }
  // Deux dents voisines ne s'interpénètrent pas : distance des axes au moins égale à la demi-somme des largeurs utiles.
  let worst = 9;
  for (const a of [A.arches.upper, A.arches.lower]) for (const s of [-1, 1]) {
    const row = a.teeth.filter((t) => t.side === s && !t.spec.missing && Math.abs(t.spec.shift) < 0.5);
    for (let i = 1; i < row.length; i++) { const p = row[i - 1]!, n = row[i]!; if (n.pos === p.pos + 1) worst = Math.min(worst, Math.hypot(n.c.x - p.c.x, n.c.z - p.c.z) / ((p.w + n.w) / 2)); }
  }
  out.push(check('anatomy', 'voisines-sans-interpenetration', worst, 0.72, 9));
  // Point de contact des incisives centrales : sans diastème ni anomalie, elles se touchent au tiers incisif (pas de « triangle noir »).
  const edge = (fdi: number, pick: (a: number, b: number) => number): number | null => {
    const m = A.meshes.find((k) => k.name === `tooth-${fdi}`);
    return m ? m.P.filter((_, i) => m.UV[i]![1] > 0.55 && m.UV[i]![1] < 0.85).map((p) => p.x).reduce((a, b) => pick(a, b)) : null;
  };
  const r11 = edge(11, Math.max), l21 = edge(21, Math.min), own = (f: string): boolean => Object.keys(q.teeth.each[f] ?? {}).length === 0;
  if (r11 !== null && l21 !== null && q.teeth.diastema === 0 && q.teeth.irregularity < 0.15 && ['natural', 'square', 'continuous'].includes(q.teeth.family) && own('11') && own('21'))
    out.push(check('anatomy', 'contact-incisives-centrales-mm', l21 - r11, -1.2, 0.45));
  if (q.teeth.family === 'natural' && Object.keys(q.teeth.each).length === 0 && q.teeth.irregularity < 0.15) {
    const sum = (a: readonly Placed[], n: number): number => a.filter((t) => t.pos <= n).reduce((s, t) => s + t.w, 0);
    out.push(check('anatomy', 'bolton-anterieur-%', (100 * sum(A.arches.lower.teeth, 3)) / sum(A.arches.upper.teeth, 3), 73.9, 80.5));
    out.push(check('anatomy', 'bolton-global-%', (100 * sum(A.arches.lower.teeth, 6)) / sum(A.arches.upper.teeth, 6), 87.5, 95));
    const i = A.arches.upper.teeth.find((t) => t.fdi === 11)!;
    out.push(check('anatomy', 'incisive-centrale-largeur-sur-hauteur', i.w / i.h, 0.68, 0.95));
  }
  out.push(check('anatomy', 'dimensions-de-reference-incisive-mm', UPPER[0]![0] - LOWER[0]![0], 2.5, 4));
  return out;
}
