import type { EyeSpec } from '../../schema';
import { lowerFrame, upperFrame, type OpeningGeometry } from './opening';
import type { Vec } from './primitives';

/**
 * ORBITE ANATOMIQUE (passe 30, `periocular.orbit`) : les zones du modelé autour de l'ouverture, en ellipses posées dans le repère de l'AXE DES CANTHI — `u` va du canthus interne vers l'externe (donc suit l'inclinaison
 * de l'œil et son côté externe), `v` lui est perpendiculaire et pointe vers la paupière inférieure. Fonctions pures partagées par le rendu (render/eye/orbit-render.ts) et la vérification.
 *   brow   : ombre sous l'arcade sourcilière (au-dessus du pli, un peu côté nez) ;      rim    : rebord osseux clair de l'arcade, au-dessus de l'ombre ;
 *   medial : paroi orbitaire médiale (ombre côté nez, le long du canthus interne) ;     trough : gouttière lacrymale — ombre allongée sous le canthus interne, qui descend vers l'extérieur (35°) ;
 *   malar  : reflet de l'os malaire (pommette), côté externe, plus bas et plus loin que le bombement de joue du raccord (`cheekJoin.lift`, qui reste le coussinet sous la paupière).
 */
export interface OrbitZone { readonly cx: number; readonly cy: number; readonly rx: number; readonly ry: number; readonly rot: number }
export interface OrbitGeometry {
  readonly axisDeg: number;
  readonly u: Vec; readonly v: Vec; readonly mid: Vec;
  readonly brow: OrbitZone; readonly rim: OrbitZone; readonly medial: OrbitZone; readonly trough: OrbitZone; readonly malar: OrbitZone;
}
/** Pente de la gouttière lacrymale par rapport à l'axe des canthi (vers l'extérieur et le bas). */
export const TROUGH_SLOPE_DEG = 35;

export function orbitOf(g: OpeningGeometry, p: { readonly transition: number }): OrbitGeometry {
  const mid = { x: (g.pi.x + g.po.x) / 2, y: (g.pi.y + g.po.y) / 2 };
  const len = Math.hypot(g.po.x - g.pi.x, g.po.y - g.pi.y) || 1;
  const u = { x: (g.po.x - g.pi.x) / len, y: (g.po.y - g.pi.y) / len };
  const v = { x: -u.y * g.s, y: u.x * g.s };   // perpendiculaire côté paupière inférieure (bas de l'image pour un œil droit)
  const w = g.w; const sp = 0.85 + 0.3 * p.transition;
  // Étendues RÉELLES de l'ouverture le long de `u` et `v` (yeux hauts, ronds, penchés ou prolongés vers l'extérieur — chibi, triangle, diamond_v2 : la largeur et la hauteur nominales ne suffisent pas) ; plancher = œil nominal (0,28 w de haut).
  const pv = (q: Vec): number => (q.x - mid.x) * v.x + (q.y - mid.y) * v.y; const pu = (q: Vec): number => (q.x - mid.x) * u.x + (q.y - mid.y) * u.y;
  let extUp = 0.6 * 0.28 * w; let extLo = 0.4 * 0.28 * w; let extIn = 0.5 * w; let extOut = 0.5 * w;
  for (let i = 0; i <= 24; i++) for (const q of [upperFrame(g, i / 24).pos, lowerFrame(g, i / 24).pos]) { extUp = Math.max(extUp, -pv(q)); extLo = Math.max(extLo, pv(q)); extIn = Math.max(extIn, -pu(q)); extOut = Math.max(extOut, pu(q)); }
  const axisDeg = (Math.atan2(u.y, u.x) * 180) / Math.PI;
  const at = (a: number, b: number): Vec => ({ x: mid.x + u.x * a * w + v.x * b, y: mid.y + u.y * a * w + v.y * b });
  const zone = (a: number, b: number, rx: number, ry: number, rot = axisDeg): OrbitZone => { const c = at(a, b); return { cx: c.x, cy: c.y, rx: rx * sp, ry: ry * sp, rot }; };
  const bBrow = -(extUp + 0.12 * w); const ryBrow = (0.17 * w + 0.1 * g.h) * sp;
  const brow = zone(-0.06, bBrow, 0.66 * w, 0.17 * w + 0.1 * g.h);
  const rim = zone(0.0, bBrow - 0.95 * ryBrow, 0.6 * w, 0.085 * w);
  const medial = zone(-(extIn / w + 0.1), -0.08 * w, 0.17 * w, 0.4 * w);
  const trough = zone(-(extIn / w - 0.2), extLo + 0.055 * w, 0.32 * w, 0.11 * w, axisDeg + g.s * TROUGH_SLOPE_DEG);
  const malar = zone(0.62 * (extOut / w), extLo + 0.24 * w, 0.3 * w, 0.13 * w);
  return { axisDeg, u, v, mid, brow, rim, medial, trough, malar };
}
export type OrbitSpec = NonNullable<NonNullable<EyeSpec['periocular']>['orbit']>;
