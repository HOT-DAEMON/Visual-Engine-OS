import type { Assembly } from '../assemble';
import { len, sub, v, type V3 } from '../math';
import { MAT } from '../mesh';
import { lipRig, lipVolume } from '../anatomy/lip-rig';
import { resolveActions } from '../pose/actions';
import { mandible } from '../pose/mandible';

export interface Check { readonly layer: 'geometry' | 'anatomy' | 'style' | 'art'; readonly id: string; readonly ok: boolean; readonly value: number; readonly expected: string }
export const check = (layer: Check['layer'], id: string, value: number, min: number, max: number): Check => ({ layer, id, value: Math.round(value * 1000) / 1000, ok: Number.isFinite(value) && value >= min && value <= max, expected: `[${min}, ${max}]` });

/** Plus grand écart entre deux suites de points. */
const gapOf = (a: readonly V3[], b: readonly V3[]): number => Math.max(0, ...a.map((p, i) => len(sub(p, b[i]!))));

export function checkGeometry(A: Assembly): Check[] {
  let bad = 0;
  for (const m of [...A.meshes, ...A.wet]) for (let i = 0; i < m.P.length; i++) for (const q of [m.P[i]!, m.N[i]!]) if (!Number.isFinite(q.x + q.y + q.z)) bad++;
  const skin = A.meshes.find((m) => m.name === 'skin')!, L = A.lips;
  const loop = [...L.border.upper, ...L.border.lower.slice(1, -1).reverse()], rim = [...L.root.upper, ...L.root.lower.slice(1, -1).reverse()];
  const cavity = A.meshes.find((m) => m.name === 'cavity')!, n = L.contact.upper.length;
  const corner = Math.max(len(sub(L.contact.upper[0]!, L.contact.lower[0]!)), len(sub(L.contact.upper[n - 1]!, L.contact.lower[n - 1]!)));
  // Interpénétration lèvre / dent : sur une grille de 1 mm, la face visible de la lèvre ne doit pas passer derrière la face avant des dents.
  const front = new Map<string, number>(), key = (p: V3): string => `${Math.round(p.x)},${Math.round(p.y)}`;
  for (const m of A.meshes) if (m.mat === MAT.enamel) for (const p of m.P) front.set(key(p), Math.max(front.get(key(p)) ?? -Infinity, p.z));
  let hits = 0, under = 0;
  for (const m of A.meshes) if (m.mat === MAT.vermilion) m.P.forEach((p, i) => {
    if (m.UV[i]![1] > 0.9) return;   // bord de contact : il a le droit d'effleurer
    const z = front.get(key(p)); if (z === undefined) return;
    hits++; if (p.z < z - 1) under++;
  });
  // Langue rentrée : elle reste en deçà de l'arcade inférieure.
  let outside = 0, total = 0;
  const shift = A.jaw.move(v(0, 0, -15)).z + 15;
  if (A.q.tongue.out < 0.03) for (const m of A.meshes) if (m.mat === MAT.tongue) for (const p of m.P) {
    total++;
    // Courbe de l'arcade inférieure (centre des couronnes) à la profondeur du sommet.
    const half = A.arches.lower.half(p.z - shift);
    if (half <= 0 ? A.arches.lower.half(p.z - shift - 1) <= 0 : Math.abs(p.x) > half + 2) outside++;
  }
  const sealed = A.q.jaw.open < 0.01 && ['part', 'upperRaise', 'upperRaiseL', 'upperRaiseR', 'lowerDepress', 'lowerDepressL', 'lowerDepressR', 'sneerL', 'sneerR', 'smile', 'smileL', 'smileR'].every((k) => A.q.muscles[k as keyof typeof A.q.muscles] === 0);
  // Conservation du volume labial : la pose comparée à la MÊME anatomie au repos.
  const still = { ...A.q, jaw: { open: 0, protrude: 0, lateral: 0, clench: 0 } };
  const calm = Object.fromEntries(Object.keys(A.q.muscles).map((k) => [k, 0])) as typeof A.q.muscles;
  const volume = lipVolume(A.rig) / lipVolume(lipRig(still, resolveActions(calm), mandible(still.jaw)));
  return [
    check('geometry', 'volume-levres-conserve', volume, 0.5, 1.25),
    check('geometry', 'sommets-non-finis', bad, 0, 0),
    check('geometry', 'etancheite-peau-levres-mm', gapOf(loop, skin.P.slice(0, loop.length)), 0, 0.001),
    check('geometry', 'etancheite-levres-cavite-mm', gapOf(rim, cavity.P.slice(0, rim.length)), 0, 0.001),
    check('geometry', 'commissures-jointes-mm', corner, 0, 0.6),
    check('geometry', 'levres-derriere-les-dents', hits ? under / hits : 0, 0, 0.04),
    check('geometry', 'langue-hors-arcade', total ? outside / total : 0, 0, 0.03),
    ...(sealed ? [check('geometry', 'occlusion-labiale-mm', Math.max(...L.contact.upper.map((p, i) => Math.abs(p.y - L.contact.lower[i]!.y))), 0, 0.6)] : []),
  ];
}
