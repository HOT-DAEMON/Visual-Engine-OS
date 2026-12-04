import type { EyeSpec } from '../../schema';
import type { Frame, OpeningGeometry } from './opening';
import { lowerFrame } from './opening';
import type { Vec } from './primitives';

/**
 * Enveloppe cutanée PÉRIOCULAIRE et raccord paupière-joue (EYE-02E, passe 29). Fonctions pures, repère local de l'œil, partagées par le rendu (render/eye/periocular-render.ts) et la vérification.
 *   anneau orbitaire : ellipse centrée sur l'ouverture ; `volume` règle le creux sombre au ras des paupières et le rebord clair, `transition` en étale les bords ;
 *   raccord à la joue : bande SOUS le bord libre inférieur (qui suit le bord réellement dessiné), `transition` en règle la largeur ; bombement de joue : ellipse sous la bande, côté externe.
 */
export const RING_LAYERS = 10;
export interface RingGeometry { readonly cx: number; readonly cy: number; readonly rx: number; readonly ry: number }
export interface CheekGeometry {
  /** Bords de la bande, du canthus interne vers l'externe : `inner` suit le bord libre décalé, `layers[k]` = bord extérieur de la k-ième couche (de plus en plus loin). */
  readonly inner: Vec[];
  readonly layers: Vec[][];
  readonly reach: number;
  readonly lift: { readonly cx: number; readonly cy: number; readonly rx: number; readonly ry: number } | null;
}
const T0 = 0.06; const T1 = 0.94; const N = 20;

export function ringOf(g: OpeningGeometry, p: NonNullable<EyeSpec['periocular']>): RingGeometry {
  const cx = g.bbox.x + g.bbox.w / 2; const cy = g.bbox.y + g.bbox.h / 2;
  // Le creux (pic à 0,6 du rayon) se loge juste au-delà du bord libre : verticalement 0,6 × ry ≈ 1,1 × la demi-hauteur de l'ouverture, horizontalement au-delà des canthi.
  return { cx, cy, rx: g.w * 0.5 * (1.45 + 0.35 * p.transition), ry: Math.max(g.hEff * (0.95 + 0.5 * p.transition), g.w * 0.28) };
}

/** `bulgeHeight` : hauteur du bourrelet inférieur (lower-lid.ts) — la bande commence sous lui. */
export function cheekJoinOf(g: OpeningGeometry, p: NonNullable<EyeSpec['periocular']>, bulgeHeight: number, frames?: { readonly lower: (t: number) => Frame }): CheekGeometry | null {
  const cj = p.cheekJoin; if (!cj) return null;
  const at = (t: number): Frame => (frames ? frames.lower(t) : lowerFrame(g, t));
  const sine = (t: number): number => Math.max(0, Math.sin(Math.PI * t)) ** 0.8;
  const d0 = g.h * 0.04 + bulgeHeight; const reach = g.h * (0.22 + 0.5 * p.transition);   // sillon sous-orbitaire : de 0,22 h (net) à 0,72 h (étalé)
  const off = (t: number, d: number): Vec => { const f = at(t); return { x: f.pos.x + f.N.x * d, y: f.pos.y + f.N.y * d }; };
  const inner: Vec[] = []; for (let i = 0; i <= N; i++) { const t = T0 + ((T1 - T0) * i) / N; inner.push(off(t, d0 * sine(t))); }
  const layers: Vec[][] = [];
  for (let k = 1; k <= RING_LAYERS; k++) { const line: Vec[] = []; for (let i = 0; i <= N; i++) { const t = T0 + ((T1 - T0) * i) / N; line.push(off(t, d0 * sine(t) + (reach * k * sine(t)) / RING_LAYERS)); } layers.push(line); }
  const f = at(0.62); const dl = d0 + reach * 1.1 + g.h * 0.1;
  const lift = cj.lift > 0.005 ? { cx: f.pos.x + f.N.x * dl, cy: f.pos.y + f.N.y * dl, rx: g.w * 0.24, ry: g.h * 0.3 } : null;
  return { inner, layers, reach, lift };
}
