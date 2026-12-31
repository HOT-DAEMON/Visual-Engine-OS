import type { NoseSide, NoseSides } from '../../../schema/face-nose-sides';

/**
 * ÉCARTS PAR CÔTÉ tirés pour un nez déjà asymétrique : chaque région tire SON côté et SON amplitude (une aile plus haute à droite n'implique pas une narine
 * plus grande à droite). Ils s'ajoutent à l'asymétrie cohérente d'ensemble. Amplitudes : choix de dessin, assez faibles pour rester un visage plausible.
 */
const KEYS: readonly (keyof NoseSide)[] = ['flare', 'height', 'lift', 'nostrilSize', 'nostrilShape', 'nostrilTilt', 'wall', 'groove'];
export const SIDE_DRAW = { light: { share: 0.3, lo: 0.2, hi: 0.45 }, strong: { share: 0.55, lo: 0.4, hi: 0.8 } } as const;

export function drawSides(r: () => number, level: 'light' | 'strong'): NoseSides | undefined {
  const law = SIDE_DRAW[level], out: { left: Record<string, number>; right: Record<string, number> } = { left: {}, right: {} };
  let any = false;
  for (const k of KEYS) {
    // trois tirages par clé, toujours consommés : ajouter une clé EN FIN de liste ne déplace pas les précédentes
    const on = r() < law.share, right = r() < 0.5, v = (law.lo + (law.hi - law.lo) * r()) * (r() < 0.5 ? -1 : 1);
    if (on) { out[right ? 'right' : 'left'][k] = Math.round(v * 1000) / 1000; any = true; }
  }
  return any ? (out as unknown as NoseSides) : undefined;
}
