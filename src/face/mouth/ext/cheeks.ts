import type { FaceParams } from '../../../schema';
import type { FaceLandmarks } from '../../landmarks';
import { halfWidthAt } from '../../outline';
import type { Bulb, MouthExt } from './types';

/**
 * JOUES (parité 3D) : masséter à l'angle de la mâchoire, joue gonflée ou creusée, buccinateur. Chaque relief est une paire ombre + lumière en
 * aplats très fondus ; la silhouette du visage appartient au moteur de tête et n'est pas modifiée.
 */
export function cheekReliefs(p: FaceParams, lm: FaceLandmarks): MouthExt['cheeks'] {
  const M = p.mouth.muscles, out: { c: Bulb; tone: 'light' | 'shadow'; opacity: number }[] = [];
  const pair = (yk: number, xk: number, rx: number, ry: number, tone: 'light' | 'shadow', opacity: number, rot = 0, dx = 0): void => {
    if (opacity <= 0) return;
    const y = lm.mouthY + yk * lm.H, half = halfWidthAt(lm.outline, y);
    for (const s of [-1, 1]) out.push({ c: { c: { x: s * half * (xk + dx), y }, rx: half * rx, ry: ry * lm.H, rotDeg: -s * rot }, tone, opacity });
  };
  const masseter = M.masseter * (0.7 + 0.6 * p.deform.articulation.clench);
  pair(0.012, 0.71, 0.12, 0.075, 'shadow', 0.34 * masseter, 16, -0.11);
  pair(0.012, 0.71, 0.12, 0.075, 'light', 0.22 * masseter, 16);
  // Joue gonflée : un dôme éclairé, cerné d'une ombre dessous ; creusée : une loge oblique sous la pommette éclairée.
  pair(-0.032, 0.6, 0.23, 0.062, 'light', 0.46 * M.puff);
  pair(0.035, 0.6, 0.25, 0.026, 'shadow', 0.62 * M.puff);
  pair(-0.012, 0.6, 0.19, 0.045, 'shadow', 0.85 * M.hollow, 34);
  pair(-0.07, 0.68, 0.19, 0.022, 'light', 0.34 * M.hollow, 24);
  pair(0, 0.47, 0.085, 0.046, 'shadow', 0.95 * M.buccinator, 8);
  return out.length ? out : null;
}
