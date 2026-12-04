import type { OpeningGeometry } from './opening';
import { cubicAt, type Vec } from './primitives';
import { reachScale } from './lid-tension';

/**
 * EYE-01B (passe 28) — surface de la paupière SUPÉRIEURE : la peau comprise entre le bord libre et la hauteur du pli (fonctions pures, repère local de l'œil). Partagée par le rendu
 * (render/eye/lid-surface-render.ts) et la vérification (verify/eye-skin.ts) : la règle lit exactement le polygone dessiné.
 * La bande suit le bord libre ; sa hauteur croît avec `lids.crease.height` et s'annule aux deux canthi (sin(πt)^0,7), là où la peau de la paupière rejoint celle du canthus.
 */
export const LID_SURFACE_MAX_REACH = 0.65;   // fraction de h : au-delà, ce serait l'arcade sourcilière
export interface LidSurface { readonly edge: readonly Vec[]; readonly top: readonly Vec[]; readonly reach: number }

/** `tension` (passe 29, `lids.tension.upper`) : une peau tendue montre moins de bande entre le bord libre et le pli (`reachScale`) ; 0 = neutre exact. */
export function lidSurface(g: OpeningGeometry, creaseHeight: number, n = 28, tension = 0): LidSurface {
  const reach = Math.min(LID_SURFACE_MAX_REACH * g.hEff, g.hEff * (0.14 + 0.5 * creaseHeight) * reachScale(tension));
  const edge: Vec[] = []; const top: Vec[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n; const e = cubicAt(g.pi, g.u1, g.u2, g.po, t);
    edge.push(e); top.push({ x: e.x, y: e.y - reach * Math.sin(Math.PI * t) ** 0.7 });
  }
  return { edge, top, reach: reach / Math.max(g.hEff, 1) };
}
