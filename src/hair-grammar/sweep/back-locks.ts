import type { P2 } from '../puff/kit';
import { slice } from '../hime/clump';
import { frameAt, makeLock } from '../strand/geometry';
import { stroke } from '../sheet/surface';
import { LQ } from '../repr/palette-lacquer';
import type { Grad, Piece } from './paint';
import type { HemCut, SweepHairSpec } from './spec';

/**
 * MÈCHES DU DOS (passe 51, atlas 05 G06 et G08) : la nappe arrière se SÉPARE vers le bas en grandes mèches effilées, de longueurs et de courbures différentes, avec de VRAIS vides entre les pointes (§4.6 :
 * « si une zone est vide, le moteur doit créer un espace réel »). Primitive réutilisée : `makeLock` (`strand/geometry.ts`), la mèche fuselée du moteur. Chaque mèche : liseré d'encre qui n'apparaît que vers le bas,
 * corps au MÊME dégradé que le fond (le raccord est invisible), un pli d'ombre du côté raie et un filet de lumière du côté balayé, tous deux en pointe.
 */
export interface BackLock { readonly root: P2; readonly tip: P2; readonly fanTop: number; readonly fanTip: number; readonly width: number; readonly sway: number; readonly hook: number }

/** Ordre : centre, extérieur côté raie, extérieur balayé, intérieur côté raie, intérieur balayé. Écart (H) de chaque pointe à la longueur `T`, pour chaque COUPE (§1.2 « extrémités de longueurs différentes »). */
const DROPS: Record<HemCut, readonly [number, number, number, number, number]> = {
  u: [-0.36, -0.14, -0.06, -0.08, 0.06],          // deux grands groupes, vide sous la nuque
  v: [0.1, -0.34, -0.26, -0.1, -0.04],            // le centre descend le plus bas, les bords remontent
  diagonal: [-0.2, -0.24, -0.04, -0.2, 0.05],     // les longueurs s'allongent vers le côté balayé
};

/** Disposition, de l'arrière vers l'avant. `sway` = ondulation douce de la mèche (H), `hook` = retour de la pointe : même geste que les nappes avant. */
export function backLocks(S: SweepHairSpec, T: number, g: () => number): BackLock[] {
  const wf = S.wFar; const wn = S.wNear; const fl = S.flare; const d = DROPS[S.cut]; const j = (a: number): number => (g() - 0.5) * a;
  const L = (root: P2, x: number, drop: number, fanTop: number, fanTip: number, width: number, sway: number, hook: number): BackLock => ({ root, tip: [x + j(0.05), T + drop + j(0.07)], fanTop, fanTip: fanTip + j(10), width: width * (0.92 + 0.16 * g()), sway: sway * (0.7 + 0.6 * g()), hook });
  return [
    L([0.01, 0.72], 0.06, d[0], 0, 24, 0.24, 0.018, -0.03),
    L([-wn * 0.55, 0.66], -wn * 0.62 - fl * 0.5, d[1], -5, -30, 0.27, 0.03, 0.04),
    L([wf * 0.6, 0.66], wf * 0.74 + fl * 0.7, d[2], 8, 38, 0.27, -0.03, -0.045),
    L([-0.17, 0.74], -0.17 - fl * 0.2, d[3], -3, 12, 0.29, -0.028, -0.04),
    L([0.19, 0.74], 0.3 + fl * 0.3, d[4], 3, 36, 0.31, 0.034, -0.05),
  ];
}

const smooth = (x: number): number => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };

/** Pièces d'une liste de mèches du dos ; `stops` = dégradé vertical partagé avec le fond (de t = 0,4 à t = `T`). */
export function backLockPieces(locks: readonly BackLock[], stops: Grad['stops'], T: number): { pieces: Piece[]; tips: P2[] } {
  const grad: Grad = { a: [0, 0.4], b: [0, T], stops }; const pieces: Piece[] = [];
  for (const q of locks) {
    const cl = makeLock({ root: q.root, tip: q.tip, fanTop: q.fanTop, fanTip: q.fanTip, peakW: q.width, tail: 0.44, uPeak: 0.28, rootK: 0.7, taperExp: 1.5, hook: q.hook, swing: { amp: q.sway, cycles: 0.85, phase: 0, from: 0.2 }, n: 30 });
    const side = (u0: number, u1: number, off: number): P2[] => Array.from({ length: 19 }, (_, i) => {
      const f = frameAt(cl, u0 + ((u1 - u0) * i) / 18); return [f.p[0] + (f.n[0] * off * f.w) / 2, f.p[1] + (f.n[1] * off * f.w) / 2] as P2;
    });
    // normale de la mèche : +normale pointe vers −s pour une mèche qui descend ; la lumière (côté balayé, +s) est donc en `off` négatif
    const body: P2[] = []; const back: P2[] = [];
    for (let i = 0; i <= 30; i++) {
      const u = i / 30; const f = frameAt(cl, u); const h = Math.max(0, f.w / 2 - 0.009 * smooth((u - 0.2) / 0.35));
      body.push([f.p[0] + f.n[0] * h, f.p[1] + f.n[1] * h]); back.push([f.p[0] - f.n[0] * h, f.p[1] - f.n[1] * h]);
    }
    pieces.push({ kind: 'back-lock-ink', ring: slice(cl, 0.2, 1), ink: true }, { kind: 'back-lock', ring: [...body, ...back.slice(1, -1).reverse()], grad },
      { kind: 'back-lock-shade', ring: stroke(side(0.16, 0.97, 0.56), q.width * 0.3, 1.15), gray: LQ.abyss, opacity: 0.55 },
      { kind: 'back-lock-light', ring: stroke(side(0.3, 0.9, -0.42), q.width * 0.17, 0.9), gray: LQ.mid + 40, opacity: 0.8 });
  }
  return { pieces, tips: locks.map((q) => q.tip) };
}
