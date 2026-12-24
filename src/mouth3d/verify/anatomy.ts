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
    check('anatomy', 'nombre-de-dents', teeth.filter((t) => !t.spec.missing).length, 20, 28),
  ];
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
