import { clamp, gauss, lerp, smooth } from '../math';
import type { Actions } from '../pose/actions';
import type { Mandible } from '../pose/mandible';
import type { Mouth3D } from '../schema';
import { ARCH } from './arch';

/** Grandeurs d'une coupe des lèvres à l'abscisse relative `s` ∈ [−1, 1] : bords de fente, épaisseurs, profondeurs. */
export interface LipStation { x: number; yU: number; yL: number; zU: number; zL: number; tU: number; tL: number; pU: number; pL: number; ev: number }
export interface LipRig { readonly halfW: number; readonly gap: number; readonly cornerY: [number, number]; readonly at: (s: number) => LipStation }

/**
 * Loi de forme des lèvres. Invariants anatomiques : (1) les deux lèvres convergent en POINTE à la commissure (épaisseurs et fente nulles en |s| = 1) ;
 * (2) l'étirement amincit, la moue épaissit et projette (volume ≈ constant) ; (3) la lèvre inférieure suit la mandibule, les commissures n'en suivent qu'un tiers ;
 * (4) rien ne s'ouvre quand l'orbiculaire scelle (`seal`, `press`) : la mâchoire peut s'ouvrir lèvres jointes.
 */
export function lipRig(q: Mouth3D, A: Actions, J: Mandible): LipRig {
  const L = q.lips, M = A.m, open = q.jaw.open;
  const halfW = (L.width / 2) * (1 + 0.13 * M.stretch + 0.11 * A.smileAvg - 0.42 * M.pucker) * (1 - 0.13 * open);
  const k = clamp((L.width / 2) / halfW, 0.65, 1.6);
  const drop = Math.max(0, J.drop);
  // Le serrage des dents met les lèvres en tension (amincies, moins projetées) sans les empêcher de découvrir les dents.
  const press = clamp(M.press + 0.3 * q.jaw.clench, 0, 1);
  const free = 1 - clamp(M.seal + M.press, 0, 1);
  const raiseC = free * (Math.min(drop, 36) * 0.085 + 6.5 * M.upperRaise + 2.6 * A.smileAvg * Math.min(1, M.part * 3 + drop / 6) + 4.2 * M.part);
  const dropC = free * Math.max(0, drop * 0.94 + Math.min(3.4, drop * 0.35) + 2.8 * M.part + 6 * M.lowerDepress + 1.4 * A.smileAvg * Math.min(1, M.part * 3 + drop / 6));
  const corner = (i: 0 | 1): number => -9.5 * A.smile[i] + 6.5 * A.frown[i] - 2 * A.sneer[i] + drop * free * 0.4 - 3.4 * L.curve + 1.8 * L.asymmetry * (i ? -1 : 1);
  const cornerY: [number, number] = [corner(0), corner(1)];
  const thick = k ** 0.45 * (1 + 0.14 * M.pucker) * (1 - 0.5 * press) * L.volume;
  const Tu = L.upper * (1 + 0.28 * L.balance) * thick, Tl = L.lower * (1 - 0.28 * L.balance) * thick;
  const ub = 0.2 + 0.18 * L.cupidWidth;
  const at = (s: number): LipStation => {
    const a = Math.min(1, Math.abs(s)), i = s < 0 ? 0 : 1, x = s * halfW;
    // Ligne de fermeture : tubercule central, deux flancs qui remontent (« M »), puis la courbe jusqu'aux commissures.
    const base = cornerY[i] * a ** 1.9 + (1 - a * a) * (0.95 * L.tubercle * gauss(a, 0, 0.15) - 0.75 * L.cupid * gauss(a, ub + 0.08, 0.17));
    const shU = Math.max(0, 1 - a ** 2.2) ** 1.05, shL = Math.max(0, 1 - a ** 2.5) ** 0.92;
    const sneer = 6.2 * A.sneer[i] * gauss(a, 0.4, 0.42) * free * (1 - a ** 4);
    const rise = raiseC * shU + sneer, fall = dropC * shL;
    let yU = base - rise, yL = base + fall;
    const bow = 1 + L.cupid * (0.2 * gauss(a, ub, 0.14) - 0.27 * gauss(a, 0, 0.12));
    const tU = Math.max(0, Tu * Math.max(0, 1 - a * a) ** 0.62 * bow);
    const tL = Math.max(0, Tl * Math.max(0, 1 - a ** 2.2) ** 0.82);
    const recess = -12.5 * a ** 2.2 - 3 * A.smile[i] * a * a - 2 * open * (1 - a * a);
    const round = 6.5 * M.pucker * (1 - a * a * 0.5);
    const back = smooth(open) * 8, protr = 8 * Math.max(0, q.jaw.protrude);
    let zU = recess + round, zL = recess + round - back * (1 - a * a) + protr * (1 - a * a) - 0.6 * (1 - a * a);
    // Lèvre inférieure rentrée sous les incisives supérieures (/f/, /v/) : son bord monte au contact du bord incisif et recule.
    const tuck = M.lowerTuck * (1 - smooth((a - 0.35) / 0.55));
    yL = lerp(yL, ARCH.upperEdgeY - 0.3, tuck); zL = lerp(zL, ARCH.frontZ + 3.4, tuck);
    yU = Math.min(yU, yL);
    const g = 1 + 0.55 * L.projection + 0.7 * M.pucker;
    return { x, yU, yL, zU, zL, tU, tL, pU: 4.6 * g * k ** 0.5 * (1 - 0.4 * press), pL: 4.1 * g * k ** 0.5 * (1 - 0.4 * press) * (1 - 0.5 * tuck), ev: clamp(L.eversion + 0.6 * M.pucker - 0.9 * press - 0.8 * tuck, -1, 1) };
  };
  return { halfW, gap: Math.max(0, at(0).yL - at(0).yU), cornerY, at };
}
