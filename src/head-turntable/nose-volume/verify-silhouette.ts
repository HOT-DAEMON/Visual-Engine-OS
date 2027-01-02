import type { HeadTurnSpec } from '../types';
import { LIT_PATTERN, lightOf } from './verify-lit';
import { check, type Check } from '../verify-types';
import { noseCel } from './cel';
import { noseVolume } from './mesh';

/**
 * LECTURE DE LA SILHOUETTE ET DE LA FORME D'OMBRE (`docs/NOSE-P3-SILHOUETTE.md`). Deux défauts vus sur les rendus et que rien ne mesurait :
 * la MARCHE d'un dos bossu (le profil monte, puis tombe à la verticale) et le CROCHET au sommet du coin d'ombre (creux du retroussé).
 * Bornes calibrées sur les rendus de ce moteur avant et après correction, pas des mesures sur des sujets réels.
 */
export const SHELF_MIN = 0.25;
export const HOOK_MAX = 0.0003;

/**
 * Plus petite avancée du profil APRÈS sa montée la plus raide, rapportée à celle de la corde : 1 = dos droit, 0 = plateau vertical (marche).
 * `z(y)` : avancée du profil ; `y0`, `y1` : racine et pointe.
 */
export function ridgeShelf(z: (y: number) => number, y0: number, y1: number): number {
  const len = y1 - y0, h = 0.04 * len, a = y0 + 0.2 * len, b = y0 + 0.8 * len;
  const slope = (y: number): number => (z(y + h) - z(y - h)) / (2 * h);
  const chord = (z(b) - z(a)) / (b - a);
  let peak = a, rise = -Infinity;
  for (let y = a; y <= y0 + 0.6 * len; y += 0.02 * len) if (slope(y) > rise) { rise = slope(y); peak = y; }
  let low = rise;
  for (let y = peak; y <= b; y += 0.02 * len) low = Math.min(low, slope(y));
  return low / chord;
}

/** Recul de la pointe du coin d'ombre en deçà de son bord interne (U) : positif = le sommet de l'ombre fait un crochet. `ring` : points de contrôle du contour, pointe en tête. */
export const wedgeHook = (ring: readonly (readonly number[])[]): number => Math.max(0, ring[1]![0]! - ring[0]![0]!);

export function noseDorsumShelfCheck(s: HeadTurnSpec): Check {
  const value = ridgeShelf(noseVolume(s).field.anchors.ridgeZ, s.nose.rootY, noseVolume(s).field.anchors.tip.y);
  return check('anatomy', 'vol.nose.dorsum-shelf', 'Profil du dos sans marche : avancée minimale sous la montée la plus raide ÷ corde (1 = droit, 0 = plateau)', value, SHELF_MIN, 1.2);
}

export function noseWedgeTipCheck(s: HeadTurnSpec): Check {
  const cel = noseCel(s, { yaw: 0, pitch: 0, roll: 0 }, lightOf(LIT_PATTERN));
  return check('style', 'vol.nose.cel-tip-hook', 'Sommet du coin d’ombre sans crochet : recul de la pointe sous son bord (U)', cel ? wedgeHook(cel.outline.control) : 0, 0, HOOK_MAX);
}
