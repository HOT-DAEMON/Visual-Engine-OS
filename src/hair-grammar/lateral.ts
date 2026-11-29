import { bladeOutline } from './blade';
import { fillPoly, makeGrid } from './compose-grid';
import { facing, project, type HeadSpec, type View } from './head';
import type { PaintedLock } from './paint';
import { v3 } from './vec';

/**
 * COUVERTURE LATÉRALE / ARRIÈRE — le contrôle qui manquait à `anat.dome` : celui-ci ne juge que la calotte du dessus, si bien qu'à ±60° / ±90° le CÔTÉ ou l'ARRIÈRE du crâne pouvait rester nu (peau visible)
 * alors que G/A/S était vert (angle mort constaté sur la planche 07 de la passe 12, `docs/HAIR-PASS12-REMAINING.md`).
 * Méthode : on échantillonne la ZONE CAPILLAIRE du crâne (élévation ≥ 18° ; derrière le visage, |azimut| ≥ 62°, ou au-dessus du front, élévation ≥ `frontEl`), on ne garde que les points TOURNÉS VERS LA CAMÉRA
 * (`facing` > 0,15 : les autres sont cachés par la tête) et on regarde s'ils sont recouverts par une lame qui se peint AU-DESSUS du visage (calques `front` et `over` : un calque `back` est dessiné derrière la tête,
 * il ne couvre pas la peau visible). La trame est la même famille que celle de la composition (cellule 3 px) ; un point compte comme couvert si une cellule de son voisinage 3 × 3 l'est (trous de rasterisation).
 */
export const LATERAL_MIN = 0.9;
/** Élévation (°) au-dessus de laquelle le front est dans la zone capillaire (sous elle : visage ou implantation du front). */
export const FRONT_EL = 52;

export interface Lateral { readonly ratio: number; readonly samples: number; readonly bare: number }

export function lateralCoverage(h: HeadSpec, view: View, painted: readonly PaintedLock[], size: { readonly w: number; readonly h: number }, frontEl = FRONT_EL): Lateral {
  const g = makeGrid(size.w, size.h, 3);
  for (const p of painted) if (p.layer !== 'back') fillPoly(g, bladeOutline(p.blade), 1);
  let n = 0; let c = 0;
  for (let el = 18; el <= 86; el += 4) for (let az = -180; az < 180; az += 5) {
    if (Math.abs(az) < 62 && el < frontEl) continue;
    const e = (el * Math.PI) / 180; const a = (az * Math.PI) / 180;
    const P = v3(h.rx * Math.cos(e) * Math.sin(a), -h.ry * Math.sin(e), h.cz + h.rz * Math.cos(e) * Math.cos(a));
    if (facing(h, view, P) <= 0.15) continue;
    const q = project(view, P); const cx = Math.floor(q.x / g.cell); const cy = Math.floor(q.y / g.cell);
    n++;
    let hit = false;
    for (let dy = -1; dy <= 1 && !hit; dy++) for (let dx = -1; dx <= 1; dx++) { const x = cx + dx; const y = cy + dy; if (x >= 0 && y >= 0 && x < g.nx && y < g.ny && g.data[y * g.nx + x]) { hit = true; break; } }
    if (hit) c++;
  }
  return { ratio: n ? c / n : 1, samples: n, bare: n - c };
}
