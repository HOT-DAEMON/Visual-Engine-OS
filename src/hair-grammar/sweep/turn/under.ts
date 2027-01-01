import { clamp, lerp, type P2 } from '../../puff/kit';
import { LQ } from '../../repr/palette-lacquer';
import type { SweepHairSpec } from '../spec';
import { section, type Shell, type Side, type V3 } from './space';
import type { Paint } from './turn';

/**
 * LA VUE DE DESSOUS. Vue presque à la verticale par en bas, la retombée se présente par ses POINTES : ni le dessin de face ni celui de dos ne la montrent (empilées par la tranche, leurs pièces faisaient un enchevêtrement
 * troué). Comme un animateur, on CHANGE DE DESSIN à cet angle : l'intérieur sombre de la chevelure derrière la tête, puis une couronne de longues mèches autour du cou, ouverte devant sur le visage.
 * Chaque point est posé sur la chute réelle (même pesanteur, même rotation de tête) : `hang` donne l'écran d'un point de la retombée à l'angle voulu.
 */
export type Hang = (at: P2, side: Side) => { readonly x: number; readonly y: number; readonly p: V3 };

const HEIGHT = 0.95;
/** Ouverture de face : demi-angle (degrés) laissé au visage de part et d'autre de l'avant. */
const OPEN = 50;
const RIM = 120;
/** Seuil (composante vers le lecteur de la verticale descendante) au-delà duquel le dessin de dessous remplace les vues de face et de dos : environ 70° de contre-plongée. */
export const UNDER = 0.935;

export interface Under { readonly back: Paint[]; readonly front: Paint[] }

/** Boucles de même sens (le remplissage SVG « non nul » les réunit au lieu de les percer). */
const turned = (p: P2[]): P2[] => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]!; a += p[i]![0] * q[1] - q[0] * p[i]![1]; } return a < 0 ? [...p].reverse() : p; };

export function underPaints(S: SweepHairSpec, shell: Shell, hang: Hang): Under {
  const t = Math.min(HEIGHT, shell.bottom - 0.05);
  const rim = Array.from({ length: RIM }, (_, i): P2 => {
    const a = (i / RIM) * 2 * Math.PI; const side: Side = Math.sin(a) >= 0 ? 1 : -1; const q = section(shell, t, side);
    const s = hang([q.c + q.a * 0.999 * Math.cos(a), t], side); return [s.x, s.y];
  });
  const cx = rim.reduce((v, p) => v + p[0], 0) / RIM, cy = rim.reduce((v, p) => v + p[1], 0) / RIM;
  /** Point de la couronne : angle en degrés (90 = devant), rayon rapporté au bord de la chute. */
  const at = (deg: number, r: number): P2 => {
    const u = (((deg % 360) + 360) % 360) / (360 / RIM); const i = Math.floor(u), k = u - i; const a = rim[i % RIM]!, b = rim[(i + 1) % RIM]!;
    return [cx + r * (lerp(a[0], b[0], k) - cx), cy + r * (lerp(a[1], b[1], k) - cy)];
  };
  const from = 90 + OPEN, to = 450 - OPEN;
  const wob = (i: number, f: number): number => 0.5 + 0.5 * Math.sin(i * f + S.seed);
  /** Longue mèche vue par en dessous : fine à la naissance, pleine aux deux tiers, finie en pointe, légèrement vrillée. */
  const lock = (a: number, width: number, root: number, tip: number, turn: number): P2[] => {
    const n = 16; const side = (w: number): P2[] => Array.from({ length: n + 1 }, (_, i) => { const k = i / n; return at(a + turn * k * k + w * width * (0.25 + 0.75 * Math.sin((Math.PI / 2) * Math.min(1, k / 0.65))) * (k < 0.65 ? 1 : Math.cos((Math.PI / 2) * ((k - 0.65) / 0.35)) ** 0.8), lerp(root, tip, k)); });
    return [...side(-1), ...side(1).reverse()];
  };
  // INTÉRIEUR : ce qu'on voit derrière la tête, bord fait de pointes
  const n = 180;
  const dome = Array.from({ length: n }, (_, i) => { const a = (i / n) * 360; const tooth = 1 - Math.abs(2 * ((i % 9) / 9) - 1); return at(a, 1.0 + 0.1 * tooth ** 2 * (0.4 + wob(Math.floor(i / 9), 2.3))); });
  const folds: P2[][] = Array.from({ length: 16 }, (_, i) => lock((i + wob(i, 1.7)) * 22.5, 3.5 + 2 * wob(i, 4.4), 0.45, 1.02, 10 * (wob(i, 2.2) - 0.5)));
  // COURONNE : nappes larges et imbriquées (un même sens de chaque côté, vers l'arrière), puis des mèches fines et longues posées dessus : un flux, pas une collerette
  const under: P2[][] = [], mid: P2[][] = [], deep: P2[][] = [], lit: P2[][] = [], glint: P2[][] = [], line: P2[][] = [];
  const count = 30;
  for (let i = 0; i < count; i++) {
    const u = i / (count - 1); const a = lerp(from + 3, to - 3, u) + 5 * (wob(i, 1.9) - 0.5); const behind = Math.sin(Math.PI * u);
    const root = 0.82 - 0.22 * behind - 0.08 * wob(i, 0.9); const tip = 1.05 + 0.08 * behind + 0.16 * wob(i, 3.1) ** 2; const turn = (a < 270 ? -1 : 1) * (20 + 14 * wob(i, 2.7));
    const back = a - turn * 0.5;   // la naissance est décalée pour que la POINTE tombe à l'angle voulu : la couronne reste fermée aux deux bouts
    under.push(lock(back, 9 + 3 * wob(i, 4.1), root + 0.02, tip - 0.07, turn));
    if (i % 3 !== 2) (i % 3 === 0 ? mid : deep).push(lock(back + 1, 4.2 + 2.6 * wob(i, 5.2), root, tip, turn));
    else line.push(lock(back, 1.1, root, tip - 0.02, turn));
    if (i % 3 === 0) lit.push(lock(back + 2, 1.7, lerp(root, tip, 0.3), tip - 0.02, turn));
    if (i % 9 === 0) glint.push(lock(back + 2.4, 0.7, lerp(root, tip, 0.55), tip - 0.05, turn));
  }
  // LA CHEVELURE QUI ENCADRE LE VISAGE, jusqu'au sommet (derrière la tête) : sans elle le visage débordait des cheveux au changement de dessin
  const frame = Array.from({ length: RIM }, (_, i): P2 => {
    const a = (i / RIM) * 2 * Math.PI; const side: Side = Math.sin(a) >= 0 ? 1 : -1; const q = section(shell, 0.34, side);
    const s = hang([q.c + q.a * 0.999 * Math.cos(a), 0.34], side); const tooth = 1 - Math.abs(2 * ((i % 8) / 8) - 1); const grow = 1 + 0.05 * tooth ** 2;
    return [cx + grow * (s.x - cx), cy + grow * (s.y - cy)];
  });
  // quelques fils courbes dans ce cadre, sur les flancs : la masse sombre garde un sens de chute (jamais un aplat découpé)
  const fx = frame.reduce((v, p) => v + p[0], 0) / RIM, fy = frame.reduce((v, p) => v + p[1], 0) / RIM;
  const on = (i: number, r: number): P2 => { const q = frame[((Math.round(i) % RIM) + RIM) % RIM]!; return [fx + r * (q[0] - fx), fy + r * (q[1] - fy)]; };
  const strand = (from: number, to: number, r: number, width: number): P2[] => { const n = 14; const line = (w: number): P2[] => Array.from({ length: n + 1 }, (_, i) => { const k = i / n; return on(lerp(from, to, k), r - 0.05 * (1 - k) + w * width * Math.sin(Math.PI * clamp(k, 0.03, 0.97))); }); return [...line(1), ...line(-1).reverse()]; };
  const sweeps: P2[][] = [], shine: P2[][] = [];
  for (let i = 0; i < 9; i++) {
    const at0 = (i / 9) * RIM + 6 * wob(i, 1.4); const way = i % 2 ? 1 : -1; const len = 12 + 9 * wob(i, 3.3); const r = 0.93 - 0.09 * wob(i, 2.6);
    sweeps.push(strand(at0, at0 + way * len, r, 0.018 + 0.012 * wob(i, 4.9)));
    if (i % 3 === 0) shine.push(strand(at0 + way * 2, at0 + way * (len - 3), r + 0.012, 0.006));
  }
  const group = (kind: string, g: string, polys: P2[][], gray: number, stroke?: number, opacity?: number): Paint => ({ kind, group: g, polys, gray, ...(stroke ? { stroke } : {}), ...(opacity !== undefined ? { opacity } : {}) });
  return {
    back: [group('below-dome', 'back/shade', [turned(frame), turned(dome)], LQ.deep + 6, 0.009), group('below-fold', 'back/body', [...folds, ...sweeps], LQ.mid - 26), group('below-fold', 'far/light', shine, LQ.mid + 6)],
    front: [group('below-base', 'back/body', under, LQ.mid - 30, 0.006), group('below-mid', 'near/body', mid, LQ.mid - 6), group('below-deep', 'near/shade', deep, LQ.mid - 20), group('below-line', 'far/line', line, LQ.deep), group('below-light', 'far/light', lit, LQ.lit - 8), group('below-sheen', 'far/sheen', glint, LQ.halo, undefined, 0.8)],
  };
}
