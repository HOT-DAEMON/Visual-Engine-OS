import { nostrilSide } from './face-tex';
import { norm, v3 } from './math';
import { PART } from './mesh';
import { buildParts } from './parts';
import { rasterize } from './raster';
import { defaultFrame, refView } from './render';
import { withRig } from './roll';
import type { HeadTurnSpec } from './types';

/**
 * NARINES VISIBLES de face (nez par régions) : pixels où chaque narine est réellement peinte, occultations comprises. Rastérisation seule, sans couleur :
 * reconnaître la narine à sa teinte exacte la manquait dès qu'elle se posait sur une surface d'un autre ton (faux positifs de `nose3d.nostril-side`).
 */
export function visibleNostrils(s: HeadTurnSpec): { left: number; right: number } {
  const view = withRig(refView(0), s), g = rasterize(buildParts(s), view, defaultFrame(900)), out = { left: 0, right: 0 };
  for (let k = 0; k < g.id.length; k++) {
    if (g.id[k] !== PART.head && g.id[k] !== PART.bump) continue;
    const p = v3(g.P[3 * k]!, g.P[3 * k + 1]!, g.P[3 * k + 2]!), n = norm(v3(g.N[3 * k]!, g.N[3 * k + 1]!, g.N[3 * k + 2]!));
    // mêmes conditions que la peinture des traits : face antérieure de la tête, normale tournée vers l'avant
    if (p.z <= 0.2 || n.z <= 0.05) continue;
    const side = nostrilSide(s, p);
    if (side) out[side]++;
  }
  return out;
}
