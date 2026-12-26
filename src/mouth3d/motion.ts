import { assemble } from './assemble';
import { salivaPlan, strandEnds } from './anatomy/saliva';
import { salivaStart, salivaStep, type Anchors, type SalivaState } from './anatomy/saliva-motion';
import { clamp, noise, unorient, v, type Pose3 } from './math';
import type { Mouth3DInput } from './schema';

/**
 * MOUVEMENTS : ce qui n'existe que dans le temps. Tout est fonction pure de (entrée, t) ou d'une suite d'images : déterministe et rejouable.
 */

/** TREMBLEMENT (pleurs, peur, rage contenue) : micro-oscillations de la mâchoire, de l'écart labial et des commissures, ~7 Hz, non périodiques. */
export function tremor(input: Mouth3DInput, t: number, amount = 0.5, seed = 1): Mouth3DInput {
  const n = (k: number): number => (noise(t * 7.3, k * 3.1, seed + k) - 0.5) * 2 * clamp(amount, 0, 1);
  const J = input.jaw ?? {}, M = input.muscles ?? {};
  return { ...input, jaw: { ...J, open: clamp((J.open ?? 0) + 0.035 * n(1), 0, 1) }, muscles: { ...M, part: clamp((M.part ?? 0) + 0.12 * n(2), 0, 1), frownL: clamp((M.frownL ?? 0) + 0.14 * n(3), 0, 1), frownR: clamp((M.frownR ?? 0) + 0.14 * n(4), 0, 1), mentalis: clamp((M.mentalis ?? 0) + 0.18 * n(5), 0, 1) } };
}

/** MASTICATION : cycle en goutte d'eau (ouverture, latéralité vers le côté travaillant, fermeture par ce côté), lèvres closes. */
export function chew(input: Mouth3DInput, t: number, side: -1 | 1 = 1, hz = 1.3): Mouth3DInput {
  const ph = 2 * Math.PI * hz * t, open = 0.2 * (0.5 - 0.5 * Math.cos(ph)), lateral = side * 0.8 * Math.max(0, Math.sin(ph - Math.PI * 0.55));
  // Ce qui se VOIT lèvres closes : buccinateur et commissure du côté travaillant, menton qui se capitonne, joue gonflée par le bol.
  const work = Math.max(0, Math.sin(ph - Math.PI * 0.35)), muscles = { ...input.muscles, seal: 1, mentalis: 0.3 * Math.max(0, -Math.cos(ph)), [side < 0 ? 'smileL' : 'smileR']: 0.42 * work, [side < 0 ? 'frownR' : 'frownL']: 0.2 * work };
  return { ...input, jaw: { ...input.jaw, open, lateral }, muscles, cheeks: { ...input.cheeks, puff: 0.3 * Math.max(0, -Math.cos(ph)) } };
}

/** Simule la salive sur une suite d'images (une par 1/`fps` s) ; `poses` = orientation de la tête par image (la gravité reste celle du monde). */
export function animateSaliva(frames: readonly Mouth3DInput[], fps = 20, poses: readonly Pose3[] = []): SalivaState[] {
  let state: SalivaState | null = null;
  return frames.map((input, i) => {
    const g = unorient(v(0, 1, 0), poses[i] ?? { yaw: 0, pitch: 0, roll: 0 }), A = assemble(input, { gravity: g }), S = A.q.saliva, P = salivaPlan(S);
    const anchors: Anchors = { ends: (s, t) => strandEnds(S, A.anchors, s, t), g, breakLength: S.breakLength, seed: S.seed, strings: P.strings, droplets: P.droplets, dropletSize: S.dropletSize, film: P.film };
    state = salivaStep(state ?? salivaStart(anchors), anchors, 1 / fps);
    return state;
  });
}
