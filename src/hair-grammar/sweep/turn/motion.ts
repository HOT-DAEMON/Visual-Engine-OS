import type { HeadPose } from './space';

/**
 * MOUVEMENT : la tête suit une trajectoire ; la chevelure libre suit une pose EN RETARD, obtenue par un ressort amorti (elle traîne au départ, dépasse à l'arrêt puis se pose : le « follow-through » des animateurs).
 * Les angles ne sont pas repliés : un tour complet reste continu.
 */
export interface Frame { readonly pose: HeadPose; readonly lag: HeadPose }
export interface Spring { readonly stiffness?: number; readonly damping?: number }
const ANGLES = ['yaw', 'pitch', 'roll'] as const;

export function swing(path: (seconds: number) => HeadPose, frames: number, fps = 24, spring: Spring = {}): Frame[] {
  const k = spring.stiffness ?? 90, c = spring.damping ?? 9; const sub = 8, dt = 1 / (fps * sub);
  const x = ANGLES.map((a) => path(0)[a] ?? 0); const v = [0, 0, 0]; const out: Frame[] = [];
  for (let f = 0; f < frames; f++) {
    const pose = path(f / fps);
    out.push({ pose, lag: { ...pose, yaw: x[0]!, pitch: x[1]!, roll: x[2]! } });
    for (let s = 0; s < sub; s++) {
      const to = path((f + (s + 1) / sub) / fps);
      for (let i = 0; i < 3; i++) { v[i] = v[i]! + dt * (k * ((to[ANGLES[i]!] ?? 0) - x[i]!) - c * v[i]!); x[i] = x[i]! + dt * v[i]!; }
    }
  }
  return out;
}

/** Départ doux, vitesse constante, arrêt doux (easing d'animation) de 0 à 1 sur `span` secondes. */
export const ease = (t: number, span: number): number => { const k = Math.max(0, Math.min(1, t / span)); return k * k * (3 - 2 * k); };
