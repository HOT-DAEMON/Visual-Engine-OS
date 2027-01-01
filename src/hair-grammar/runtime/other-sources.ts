import type { SimResult } from '../../face/hair/sim';
import type { HairStructure } from '../structure/types';
import type { V3 } from '../sweep/turn/space';
import { rigidSource, type HairSource } from './source';

/**
 * ADAPTATEURS des deux autres géométries 3D du dépôt vers le contrat commun.
 *  - Verlet (`face/hair/sim`) : pixels, x droite, y bas, z vers le lecteur, origine au centre du visage (sommet y = −H/2, menton +H/2) → `hair_local` : on divise par H et le sommet passe à t = 0.
 *  - Volume reconstruit (`structure`) : repère de la tête de la grammaire (origine au centre du crâne, sommet y = −0,46, crâne centré en z = −0,03) → `hair_local`.
 */
export function verletSource(chains: SimResult['chains'], H: number): HairSource {
  return rigidSource('verlet-3d', chains.map((c, i) => ({ id: `${c.mass}-${i}`, rest: c.pts.map((p) => [p.x / H, p.y / H + 0.5, p.z / H] as V3) })));
}

export function volumeSource(S: HairStructure): HairSource {
  const chains = S.strands.flatMap((s) => {
    if (s.volume.state !== 'deduced') return [];                              // pas de profondeur déduite : on n'en invente pas
    const pts = s.volume.value.points.flatMap((p) => (p ? [[p.x, p.y + 0.46, p.z + 0.03] as V3] : []));
    if (s.rootEnd.state === 'deduced' && s.rootEnd.value === 1) pts.reverse();
    return [{ id: s.id, rest: pts }];
  });
  return rigidSource('volume-3d', chains);
}
