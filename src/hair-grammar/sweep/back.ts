import type { P2 } from '../puff/kit';
import { LQ, PLUM } from '../repr/palette-lacquer';
import { backLockPieces, backLocks } from './back-locks';
import { chain, inset, lens, type Cubic } from './curves';
import type { Piece } from './paint';
import type { SweepHairSpec } from './spec';

/** Valeurs de la masse arrière (position le long du dégradé, palier). À hauteur du visage elle reste au-dessus de l'ombre profonde : sinon elle se lit comme un TROU autour des joues et des oreilles. */
export const BACK_STOPS = [[0, LQ.deep], [0.28, LQ.deep + 20], [0.55, LQ.mid + 8], [0.8, LQ.mid - 6], [1, PLUM]] as const;

/**
 * MASSE ARRIÈRE (atlas 05 G05-G07) : un fond COURT derrière le crâne et la nuque, prolongé par les grandes mèches de `back-locks.ts`. Sombre derrière le cou (ombre de la tête), plus colorée là où elle s'évase.
 * Peinte derrière la tête et le cou par le moteur (`jawBacking`) : fond, mèches, ombre du cou, mèches derrière les joues.
 */
export function backMass(S: SweepHairSpec, g: () => number): { ring: P2[]; bands: Piece[]; points: P2[] } {
  const T = S.length + 0.1; const wf = S.wFar; const wn = S.wNear;
  const L0: P2 = [-0.3, 0.3]; const R0: P2 = [0.3, 0.3];
  const cb = Math.min(1.34, T - 0.55);   // bas du fond : TOUJOURS caché sous le corps des mèches
  // flancs tenus À L'INTÉRIEUR des nappes avant et des mèches : le fond ne dessine jamais la silhouette du bas
  const xr = Math.max(wf - 0.12, 0.432); // derrière l'oreille le bord avant s'écarte jusqu'à 0,394 : le fond doit aller au-delà, sinon un liseré de décor apparaît
  const bl: P2 = [-wn + 0.19, cb]; const br: P2 = [xr - 0.11, cb];
  const left = chain([L0, [-wn + 0.11, 0.4], [-wn + 0.15, 0.72], [-wn + 0.14, 1.02]], [[-wn + 0.14, 1.02], [-wn + 0.13, 1.14], [-wn + 0.15, cb - 0.08], bl]);
  const hem = chain([bl, [-wn + 0.3, cb - 0.09], [xr - 0.24, cb - 0.12], br]);
  const right = chain([br, [xr - 0.05, cb - 0.08], [xr - 0.03, 1.14], [xr - 0.02, 1.02]], [[xr - 0.02, 1.02], [xr, 0.72], [xr, 0.4], R0]);
  const ring: P2[] = [...left, ...hem.slice(1), ...right.slice(1)];
  const bands: Piece[] = [
    { kind: 'back-ink', ring, ink: true },
    { kind: 'back-body', ring: inset(ring, 0.009), grad: { a: [0, 0.4], b: [0, T], stops: BACK_STOPS } },
  ];
  const locks = backLockPieces(backLocks(S, T, g), BACK_STOPS, T); bands.push(...locks.pieces);
  // ombre de la tête et du cou contre la nappe : elle ÉPOUSE la mâchoire puis le cou ; plus large, elle noircit les joues et creuse un trou autour du visage
  const low = cb - 0.1;   // l'ombre s'arrête AU-DESSUS des vides entre les mèches (sinon un voile gris flotte sur le décor)
  bands.push({ kind: 'neck-shade', ring: chain([[-0.29, 0.5], [-0.27, 0.86], [-0.13, low - 0.004], [0, low]], [[0, low], [0.13, low - 0.004], [0.27, 0.86], [0.29, 0.5]]),
    grad: { a: [0, 0.7], b: [0, low], stops: [[0, LQ.abyss, 0.4], [0.6, LQ.abyss, 0.3], [1, LQ.abyss, 0.04]] } });
  // mèches qui passent DERRIÈRE les joues et les oreilles : le fond est de la chevelure, avec un flux
  for (const [w, sn] of [[wf, 1], [wn, -1]] as const) for (let i = 0; i < 2; i++) {
    const x = sn * (0.31 + 0.05 * i + 0.012 * Math.sin(S.seed * 7 + i * 3 + sn)); const low = 1.08 + 0.16 * i; const k = Math.min(1, (w - 0.05) / 0.55);
    const path: Cubic = [[x * 0.82 * k, 0.3 + 0.07 * i], [x * 1.14 * k, 0.55], [x * 0.8 * k, 0.86], [x * 1.04 * k, low]];
    bands.push({ kind: 'back-strand', ring: lens(path, i === 1 ? 0.028 : 0.018, 1), gray: i === 1 ? LQ.mid : LQ.deep + 14, opacity: 0.6 });
  }
  return { ring, bands, points: locks.tips };
}
